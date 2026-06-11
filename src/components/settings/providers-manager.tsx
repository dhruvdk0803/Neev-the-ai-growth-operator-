"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

interface Credential {
  id: string;
  provider: string;
  label: string;
  baseUrl: string | null;
  defaultModel: string | null;
  isEnabled: boolean;
  maskedKey: string;
}

const PROVIDER_OPTIONS = [
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic" },
  { id: "gemini", label: "Google Gemini" },
  { id: "openrouter", label: "OpenRouter" },
  { id: "groq", label: "Groq" },
  { id: "mistral", label: "Mistral" },
  { id: "ollama", label: "Ollama (local)" },
  { id: "custom", label: "Custom (OpenAI-compatible)" },
];

export function ProvidersManager() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    provider: "openai",
    label: "",
    apiKey: "",
    baseUrl: "",
    defaultModel: "",
  });
  const [error, setError] = useState<string | null>(null);

  const { data } = useQuery<{ credentials: Credential[] }>({
    queryKey: ["provider-credentials"],
    queryFn: async () => {
      const res = await fetch("/api/settings/providers");
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["provider-credentials"] });

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/settings/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          label: form.label || PROVIDER_OPTIONS.find((p) => p.id === form.provider)?.label,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Could not save");
    },
    onSuccess: () => {
      invalidate();
      setShowForm(false);
      setForm({ provider: "openai", label: "", apiKey: "", baseUrl: "", defaultModel: "" });
      setError(null);
    },
    onError: (e) => setError(e.message),
  });

  const toggle = useMutation({
    mutationFn: async ({ id, isEnabled }: { id: string; isEnabled: boolean }) => {
      await fetch(`/api/settings/providers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled }),
      });
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await fetch(`/api/settings/providers/${id}`, { method: "DELETE" });
    },
    onSuccess: invalidate,
  });

  const credentials = data?.credentials ?? [];

  return (
    <div className="space-y-4">
      {credentials.length === 0 && !showForm && (
        <div className="rounded-[14px] border border-dashed border-black/15 p-6 text-center">
          <KeyRound className="mx-auto size-6 text-muted" strokeWidth={1.75} />
          <p className="mt-2 text-sm font-medium">No providers connected yet</p>
          <p className="mt-1 text-sm text-muted">
            Add a key to power analyses with a live AI engine.
          </p>
        </div>
      )}

      {credentials.map((credential) => (
        <div
          key={credential.id}
          className="flex items-center justify-between gap-4 rounded-[14px] border border-black/[0.06] p-4"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-bold">{credential.label}</p>
              <Badge variant={credential.isEnabled ? "success" : "default"}>
                {credential.isEnabled ? "active" : "disabled"}
              </Badge>
            </div>
            <p className="mt-0.5 truncate text-sm text-muted">
              {credential.provider} · {credential.maskedKey}
              {credential.defaultModel ? ` · ${credential.defaultModel}` : ""}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                toggle.mutate({ id: credential.id, isEnabled: !credential.isEnabled })
              }
            >
              {credential.isEnabled ? "Disable" : "Enable"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => remove.mutate(credential.id)}
              aria-label="Delete credential"
            >
              <Trash2 className="size-4 text-error" />
            </Button>
          </div>
        </div>
      ))}

      {showForm ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
          className="space-y-4 rounded-[14px] border border-black/[0.06] bg-sand p-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="provider">Provider</Label>
              <select
                id="provider"
                value={form.provider}
                onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
                className="h-11 w-full rounded-[14px] border border-black/10 bg-white px-4 text-sm focus:border-terracotta focus:outline-none"
              >
                {PROVIDER_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="label">Label (optional)</Label>
              <Input
                id="label"
                value={form.label}
                onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                placeholder="e.g. Production key"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="apiKey">API key</Label>
            <Input
              id="apiKey"
              type="password"
              value={form.apiKey}
              onChange={(e) => setForm((f) => ({ ...f, apiKey: e.target.value }))}
              placeholder="sk-…"
              required
            />
          </div>
          {(form.provider === "custom" || form.provider === "ollama") && (
            <div>
              <Label htmlFor="baseUrl">Base URL</Label>
              <Input
                id="baseUrl"
                value={form.baseUrl}
                onChange={(e) => setForm((f) => ({ ...f, baseUrl: e.target.value }))}
                placeholder="https://my-endpoint.example.com/v1"
              />
            </div>
          )}
          <div>
            <Label htmlFor="defaultModel">Default model (optional)</Label>
            <Input
              id="defaultModel"
              value={form.defaultModel}
              onChange={(e) => setForm((f) => ({ ...f, defaultModel: e.target.value }))}
              placeholder="Leave empty for a sensible default"
            />
          </div>

          {error && <p className="text-sm text-error">{error}</p>}

          <div className="flex gap-2">
            <Button type="submit" loading={create.isPending}>
              Save provider
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="secondary" onClick={() => setShowForm(true)}>
          <Plus className="size-4" /> Add provider
        </Button>
      )}
    </div>
  );
}

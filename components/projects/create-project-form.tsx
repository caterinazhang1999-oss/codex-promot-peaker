"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function CreateProjectForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="grid gap-3 border border-black/8 bg-white/56 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);

        startTransition(async () => {
          const response = await fetch("/api/projects", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              name,
              description
            })
          });

          const payload = await response.json();

          if (!response.ok) {
            setError(payload.message ?? "项目创建失败。");
            return;
          }

          setName("");
          setDescription("");
          router.push(`/projects/${payload.project.id}`);
          router.refresh();
        });
      }}
    >
      <div>
        <label className="mb-2 block text-sm text-black/54" htmlFor="project-name">
          新项目名称
        </label>
        <input
          id="project-name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="例如：Editorial Commerce"
          className="minimal-input"
        />
      </div>
      <div>
        <label className="mb-2 block text-sm text-black/54" htmlFor="project-description">
          项目描述
        </label>
        <textarea
          id="project-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="一句话描述这个项目的视觉方向"
          className="minimal-input min-h-[110px]"
        />
      </div>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="border border-black bg-black px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "创建中..." : "创建项目"}
        </button>
        {error ? <p className="text-sm text-clay">{error}</p> : null}
      </div>
    </form>
  );
}

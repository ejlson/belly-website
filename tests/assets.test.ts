import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { food } from "@/lib/menu";
import { film, img, loaderPhotos } from "@/lib/site";

const publicDir = join(__dirname, "..", "public");

const paths: [string, string][] = [
  ...Object.entries(img).map(([k, p]): [string, string] => [`img.${k}`, p]),
  ["film", film],
  ...loaderPhotos.map((p, i): [string, string] => [`loaderPhotos[${i}]`, p]),
  ...food.flatMap((s): [string, string][] => (s.image ? [[`food.${s.id}.image`, s.image.src]] : [])),
];

describe("referenced assets exist under public/", () => {
  it("has something to check", () => {
    expect(paths.length).toBeGreaterThan(0);
  });

  it.each(paths)("%s → %s", (_label, p) => {
    expect(p.startsWith("/"), `${p} should be root-relative`).toBe(true);
    const file = join(publicDir, p);
    expect(existsSync(file), `missing ${file}`).toBe(true);
    expect(statSync(file).size, `${file} is empty`).toBeGreaterThan(0);
  });
});

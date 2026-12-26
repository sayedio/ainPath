import { describe, expect, it, vi } from "vitest";
import { fail, fileHeader, formOf } from "@/lib/api";
import { HttpError } from "@/lib/http-error";

describe("answers to odd requests", () => {
  it("keeps a Bangla file name, and gives old browsers a plain one", () => {
    const h = fileHeader("attachment", "আইনপথ-রিপোর্ট.pdf");
    expect(h).toMatch(/^attachment; filename="[\x20-\x7e]+\.pdf"; filename\*=UTF-8''/);
    expect(decodeURIComponent(h.split("UTF-8''")[1])).toBe("আইনপথ-রিপোর্ট.pdf");
  });

  it("cannot be tricked into a second header through a file name", () => {
    expect(fileHeader("inline", 'a"\r\nset-cookie: x=1')).not.toMatch(/[\r\n]|filename="a""/);
  });

  it("refuses a broken form or broken JSON politely, and hides what went wrong inside", async () => {
    const broken = new Request("http://x/", { method: "POST", body: "not a form", headers: { "content-type": "multipart/form-data; boundary=q" } });
    await expect(formOf(broken)).rejects.toMatchObject({ status: 400 });
    expect(fail(new SyntaxError("Unexpected token")).status).toBe(400);
    expect(fail(new HttpError(404, "not-found")).status).toBe(404);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = fail(new Error("password in here"));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("password");
    expect(JSON.stringify(log.mock.calls)).not.toContain("password");
    log.mockRestore();
  });
});

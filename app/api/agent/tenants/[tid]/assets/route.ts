import { fail, ok, uploadedFile, withConsole } from "@/lib/agent/guard";

export const dynamic = "force-dynamic";
/** The live agent reads and scores the file before it answers. */
export const maxDuration = 120;

export const POST = (req: Request, { params }: { params: Promise<{ tid: string }> }) =>
  withConsole(async (b) => {
    const fd = await req.formData();
    const file = uploadedFile(fd);
    if (typeof file === "string") return fail(422, file);
    const requestId = String(fd.get("request_id") ?? "").trim() || null;
    return ok(await b.uploadAsset((await params).tid, file, requestId));
  });

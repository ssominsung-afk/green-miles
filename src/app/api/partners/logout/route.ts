import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/partners/auth";

export async function POST(req: Request) {
    const res = NextResponse.redirect(new URL("/partners", req.url), 303);
    res.cookies.delete(SESSION_COOKIE);
    return res;
}

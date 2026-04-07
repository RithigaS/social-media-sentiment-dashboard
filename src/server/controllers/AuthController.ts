import { NextResponse } from "next/server";
import { clearSession, setSession, verifySession } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { AuthService } from "@/server/services/AuthService";

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  async signup(req: Request) {
    try {
      await connectToDatabase();
      const body = (await req.json()) as {
        email?: string;
        password?: string;
        adminInviteCode?: string;
      };
      const user = await this.authService.signup(
        body.email ?? "",
        body.password ?? "",
        body.adminInviteCode
      );
      await setSession(user.username, user.role);
      return NextResponse.json(
        { ok: true, email: user.username, username: user.username, role: user.role },
        { status: 201 }
      );
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Signup failed." },
        { status: 400 }
      );
    }
  }

  async login(req: Request) {
    try {
      await connectToDatabase();
      const body = (await req.json()) as { email?: string; password?: string };
      const user = await this.authService.login(body.email ?? "", body.password ?? "");
      await setSession(user.username, user.role);
      return NextResponse.json({ ok: true, email: user.username, username: user.username, role: user.role });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Login failed." },
        { status: 401 }
      );
    }
  }

  async logout() {
    await clearSession();
    return NextResponse.json({ ok: true });
  }

  async me() {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      email: session.username,
      username: session.username,
      role: session.role
    });
  }
}

"use client";

export default function LogoutButton() {
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }
  return (
    <button onClick={logout} className="rounded-lg bg-slate-800 px-3 py-1.5 hover:bg-slate-700">
      Logout
    </button>
  );
}

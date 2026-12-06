import Link from "next/link";
import PostForm from "@/components/PostForm";

export default function ResetPasswordPage({ searchParams }: { searchParams: { token?: string } }) {
  if (!searchParams.token) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-xl font-bold">This reset link is incomplete</h1>
          <p className="mt-2 text-slate-400">Open the link from your email again, or request a new one.</p>
          <Link href="/forgot-password" className="mt-4 inline-block text-cyan-400 hover:underline">Request a new link</Link>
        </div>
      </div>
    );
  }
  return (
    <PostForm
      title="Set a new password"
      subtitle="Use at least 10 characters."
      fields={[
        { name: "password", label: "New password", type: "password", autoComplete: "new-password" },
        { name: "confirm", label: "Confirm password", type: "password", autoComplete: "new-password" },
      ]}
      hidden={{ token: searchParams.token }}
      endpoint="/api/auth/reset"
      submitLabel="Save password"
      redirectTo="/login"
    />
  );
}

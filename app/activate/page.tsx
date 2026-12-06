import Link from "next/link";
import PostForm from "@/components/PostForm";

export default function ActivatePage({ searchParams }: { searchParams: { token?: string } }) {
  if (!searchParams.token) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-xl font-bold">This invitation link is incomplete</h1>
          <p className="mt-2 text-slate-400">Open the full link from your invitation email, or ask your CR or Admin to resend it.</p>
          <Link href="/login" className="mt-4 inline-block text-cyan-400 hover:underline">Go to log in</Link>
        </div>
      </div>
    );
  }
  return (
    <PostForm
      title="Activate your account"
      subtitle="Create a password to finish setting up your Raisoniuns account. Use at least 10 characters."
      fields={[
        { name: "password", label: "Create password", type: "password", autoComplete: "new-password" },
        { name: "confirm", label: "Confirm password", type: "password", autoComplete: "new-password" },
      ]}
      hidden={{ token: searchParams.token }}
      endpoint="/api/invitations/accept"
      submitLabel="Activate account"
      redirectTo="/login"
    />
  );
}

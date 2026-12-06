import Link from "next/link";
import PostForm from "@/components/PostForm";

export default function LoginPage() {
  return (
    <PostForm
      title="Log in"
      subtitle="Students, CRs and Admins log in here. Accounts are created by your Admin or CR."
      fields={[
        { name: "email", label: "Email", type: "email", autoComplete: "email" },
        { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
      ]}
      endpoint="/api/auth/login"
      submitLabel="Log in"
      redirectTo="/dashboard"
      footer={<Link href="/forgot-password" className="text-cyan-400 hover:underline">Forgot password?</Link>}
    />
  );
}

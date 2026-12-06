import Link from "next/link";
import PostForm from "@/components/PostForm";

export default function ForgotPasswordPage() {
  return (
    <PostForm
      title="Forgot password"
      subtitle="Enter your registered email. We will send a reset link that expires in 30 minutes."
      fields={[{ name: "email", label: "Registered email", type: "email", autoComplete: "email" }]}
      endpoint="/api/auth/forgot"
      submitLabel="Send reset link"
      footer={<Link href="/login" className="text-cyan-400 hover:underline">Back to log in</Link>}
    />
  );
}

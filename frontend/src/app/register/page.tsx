"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { BeaconArcField, BeaconMark } from "@/components/beacon-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiFetch } from "@/lib/api";
import { registerSchema, type RegisterFormValues } from "@/lib/validation";
import type { User } from "@/types/auth";

export default function RegisterPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (!isLoading && user) {
      router.replace("/dashboard");
    }
  }, [isLoading, user, router]);

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);
    try {
      await apiFetch<User>("/api/auth/register", {
        method: "POST",
        redirectOn401: false,
        body: JSON.stringify({
          fullName: values.fullName,
          email: values.email,
          password: values.password,
        }),
      });
      toast.success("Account created. Sign in to continue.");
      router.replace("/login");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "EMAIL_TAKEN") {
          setError("email", { message: err.message });
        } else if (Object.keys(err.fieldErrors).length > 0) {
          for (const [field, msg] of Object.entries(err.fieldErrors)) {
            if (field === "fullName" || field === "email" || field === "password") {
              setError(field, { message: msg });
            }
          }
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError("Unable to create account right now. Check your connection and try again.");
      }
    }
  };

  return (
    <main className="grid min-h-screen bg-[var(--bg)] text-[var(--text)] lg:grid-cols-2">
      {/* Left: Form */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-[380px] space-y-8">
          <div className="flex items-center gap-2.5 text-[var(--text)]">
            <BeaconMark className="h-6 w-6" />
            <span className="text-[17px] font-semibold tracking-tight">Beacon</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-[24px] font-semibold leading-tight tracking-tight">
              Create your Beacon account
            </h1>
            <p className="text-[15px] text-[var(--text-muted)]">
              Save up to 10 emergency contacts and practice alert readiness.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {formError && (
              <div
                role="alert"
                className="rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-[13px] text-[var(--sos-text)]"
              >
                {formError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="reg-name">Full name</Label>
              <Input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder="Aarav Sharma"
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? "reg-name-error" : undefined}
                {...register("fullName")}
              />
              {errors.fullName && (
                <p id="reg-name-error" className="text-[13px] text-[var(--sos-text)]">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-email">Email</Label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "reg-email-error" : undefined}
                {...register("email")}
              />
              {errors.email && (
                <p id="reg-email-error" className="text-[13px] text-[var(--sos-text)]">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-password">Password</Label>
              <div className="relative">
                <Input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 8 characters with a letter and number"
                  className="pr-11"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "reg-password-error" : undefined
                  }
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p id="reg-password-error" className="text-[13px] text-[var(--sos-text)]">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-confirm">Confirm password</Label>
              <div className="relative">
                <Input
                  id="reg-confirm"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  className="pr-11"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? "reg-confirm-error" : undefined
                  }
                  {...register("confirmPassword")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] cursor-pointer"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p id="reg-confirm-error" className="text-[13px] text-[var(--sos-text)]">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              className="h-11 w-full"
            >
              {isSubmitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>{isSubmitting ? "Creating account..." : "Create account"}</span>
            </Button>
          </form>

          <div className="border-t border-[var(--border)] pt-5 flex flex-col gap-2">
            <p className="text-[15px] text-[var(--text-muted)]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-[var(--text)] underline underline-offset-4 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] rounded"
              >
                Sign in
              </Link>
            </p>
            <p className="text-[13px] text-[var(--text-muted)] lg:hidden">
              Simulation mode. No real messages are sent.
            </p>
          </div>
        </div>
      </div>

      {/* Right: Quiet concentric arc field */}
      <div className="relative hidden overflow-hidden border-l border-[var(--border)] bg-[var(--surface)] lg:flex lg:items-end lg:p-10">
        <BeaconArcField className="absolute -right-12 -bottom-12 h-[540px] w-[540px] text-[var(--text)]" />
        <p className="relative text-[13px] text-[var(--text-muted)]">
          Simulation mode. No real messages are sent.
        </p>
      </div>
    </main>
  );
}

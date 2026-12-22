"use client";

import { useCallback, useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LobbyMonster,
  LobbyRobot,
} from "@/features/live-game-session/match/components/lobby-team-characters";
import { normalizeDigits } from "@/lib/normalize-digits";
import { useAuth } from "../providers/auth-provider";
import {
  requestOtp,
  toOtpError,
  type OtpChannel,
  type OtpError,
} from "../api/otp-api";
import { OtpCodeInput } from "./otp-code-input";
import { consumePostAuthDestination } from "../navigation/post-auth-destination";

type Step = "identifier" | "code";

/**
 * Passwordless login: choose a channel, receive a code, enter it.
 *
 * No password field, and no OTP logic — the client never generates, validates,
 * or ages a code. It sends an identifier, renders whatever the server says, and
 * exchanges six digits for the same session the rest of the app already uses.
 */
/**
 * Whether a player may sign in with a phone number.
 *
 * Off until SMS delivery is live: the tab asked for a number and then sent
 * nothing, so somebody sat waiting for a code that was never coming. The
 * phone path itself is untouched — flip this and it is back.
 */
export const PHONE_LOGIN_ENABLED = false;

export function PasswordlessLoginForm({
  allowPhone = PHONE_LOGIN_ENABLED,
}: {
  allowPhone?: boolean;
} = {}) {
  const router = useRouter();
  const { loginWithOtp } = useAuth();

  const [channel, setChannel] = useState<OtpChannel>("email");
  const [step, setStep] = useState<Step>("identifier");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<OtpError | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((left) => left - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const switchChannel = (next: OtpChannel) => {
    setChannel(next);
    setError(null);
    setIdentifier("");
  };

  const send = useCallback(async (target: string) => {
    setBusy(true);
    setError(null);
    try {
      const result = await requestOtp(target);
      setStep("code");
      setCode("");
      setCooldown(result.resendAvailableInSeconds);
    } catch (cause) {
      const otpError = toOtpError(cause);
      setError(otpError);
      if (otpError.retryAfterSeconds) setCooldown(otpError.retryAfterSeconds);
    } finally {
      setBusy(false);
    }
  }, []);

  const verify = useCallback(
    async (entered: string) => {
      setBusy(true);
      setError(null);
      try {
        const result = await loginWithOtp(identifier, entered);
        if (result.user.role !== "admin") trackEvent("login");
        router.push(
          result.user.role === "admin"
            ? "/admin"
            : consumePostAuthDestination("/"),
        );
      } catch (cause) {
        const otpError = toOtpError(cause);
        setError(otpError);
        setCode("");
        // A throttle is a pause, not a lockout — the code stays valid. Showing
        // the server's retry delay is the only honest thing to display, since
        // there is no attempt allowance to count down any more.
        if (otpError.retryAfterSeconds) setCooldown(otpError.retryAfterSeconds);
      } finally {
        setBusy(false);
      }
    },
    [identifier, loginWithOtp, router],
  );

  const smsUnavailable = error?.code === "SMS_OTP_NOT_AVAILABLE";
  const expired =
    error?.code === "OTP_EXPIRED" || error?.code === "OTP_INVALID_OR_EXPIRED";

  const fieldClass =
    "box-border block h-[66px] w-full rounded-[18px] border-[3px] border-[#1B173B] bg-white px-5 text-left font-body text-[19px] text-[#1B173B] shadow-none outline-none placeholder:text-[#8A86A3] focus-visible:ring-4 focus-visible:ring-[#D9B168] focus-visible:ring-offset-0";

  return (
    <>
      <section
        dir="rtl"
        data-testid="login-card"
        className="relative box-border w-full max-w-[480px] rounded-[34px] border-[3px] border-[#1B173B] bg-white px-[22px] pb-8 pt-[72px] text-center font-body text-[#1B173B] shadow-[7px_8px_0_#1B173B] sm:px-10 sm:pb-[42px] sm:pt-[78px]"
      >
        <span
          aria-hidden
          className="absolute right-1/2 top-[-62px] -mr-[108px] flex gap-2"
        >
          <LobbyRobot className="block h-[113px] w-[104px]" />
          <LobbyMonster className="block h-[113px] w-[104px]" />
        </span>

        {step === "identifier" ? (
          <div className="akwaan-rise">
            <h1 className="m-0 font-display text-[30px] font-extrabold leading-[1.5] sm:text-[36px]">
              ياهلا فيك!
            </h1>
            <p className="mb-[26px] mt-1 text-lg text-[#4A5468]">
              بنرسل لك رمز، ما يحتاج كلمة مرور
            </p>

            {allowPhone && (
              <div
                className="mb-5 grid grid-cols-2 gap-1 rounded-full border-[3px] border-[#1B173B] bg-white p-1"
                role="tablist"
                aria-label="طريقة تسجيل الدخول"
              >
                {(
                  [
                    ["email", "الإيميل"],
                    ["phone", "الجوال"],
                  ] as Array<[OtpChannel, string]>
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={channel === value}
                    onClick={() => switchChannel(value)}
                    data-testid={`otp-channel-${value}`}
                    className={[
                      "min-h-11 rounded-full px-2 text-base font-bold transition-colors",
                      channel === value
                        ? "bg-[#D9B168]"
                        : "text-[#4A5468] hover:bg-[#EAE4FA]",
                    ].join(" ")}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void send(identifier);
              }}
            >
              {channel === "email" ? (
                <label
                  htmlFor="otp-email"
                  className="block text-right text-[17px] font-bold"
                >
                  إيميلك
                  <input
                    id="otp-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    dir="ltr"
                    lang="en"
                    placeholder="name@example.com"
                    data-testid="otp-email-input"
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    className={`${fieldClass} mb-5 mt-2 font-normal`}
                  />
                </label>
              ) : (
                <label
                  htmlFor="otp-phone"
                  className="block text-right text-[17px] font-bold"
                >
                  جوالك
                  <span className="mb-5 mt-2 flex items-center gap-2" dir="ltr">
                    {/* Saudi numbers are the only supported format, so the
                        country code is shown rather than asked for. */}
                    <span className="grid h-[66px] place-items-center rounded-[18px] border-[3px] border-[#1B173B] bg-[#EAE4FA] px-3.5 text-base font-bold">
                      +966
                    </span>
                    <input
                      id="otp-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      dir="ltr"
                      lang="en"
                      placeholder="5XXXXXXXX"
                      data-testid="otp-phone-input"
                      value={identifier}
                      onChange={(event) =>
                        setIdentifier(normalizeDigits(event.target.value))
                      }
                      className={`${fieldClass} min-w-0 flex-1 font-normal`}
                    />
                  </span>
                </label>
              )}

              {error && (
                <p
                  role="alert"
                  data-testid="otp-error"
                  className="mb-4 rounded-xl border-2 border-[#1B173B] bg-[#EAE4FA] px-3 py-2 text-sm font-semibold"
                >
                  {error.message}
                </p>
              )}

              {smsUnavailable && (
                <p className="mb-4 text-sm text-[#4A5468]">
                  استخدم الإيميل عشان تدخل.
                </p>
              )}

              <button
                type="submit"
                className="box-border flex h-[66px] w-full items-center justify-center whitespace-nowrap rounded-full border-[3px] border-[#1B173B] bg-[#D9B168] px-[26px] font-display text-[21px] font-extrabold leading-none text-[#1B173B] shadow-[4px_5px_0_#1B173B] transition-transform duration-150 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                disabled={busy || !identifier.trim()}
                aria-busy={busy}
                data-testid="otp-request-button"
              >
                {busy ? "نرسل الرمز…" : "أرسل لي الرمز"}
              </button>
            </form>
          </div>
        ) : (
          <div className="akwaan-rise">
            <h1 className="m-0 font-display text-[27px] font-extrabold leading-[1.5] min-[400px]:text-[30px] sm:text-[32px]">
              {channel === "email" ? "وصلك رمز على إيميلك" : "وصلك رمز على جوالك"}
            </h1>
            <p className="mb-[26px] mt-1 text-[17px] text-[#4A5468]">
              <bdi dir="ltr">
                {channel === "phone" ? `+966 ${identifier}` : identifier}
              </bdi>{" "}
              <button
                type="button"
                data-testid="otp-change-identifier"
                className="text-[#57429F] underline underline-offset-4"
                onClick={() => {
                  setStep("identifier");
                  setError(null);
                  setCode("");
                }}
              >
                غيّره
              </button>
            </p>

            {/* Six digits verify themselves the moment the last one lands. */}
            <OtpCodeInput
              value={code}
              onChange={setCode}
              onComplete={(entered) => void verify(entered)}
              disabled={busy}
              invalid={Boolean(error)}
            />

            {error && (
              <p
                role="alert"
                data-testid="otp-error"
                className="mb-0 mt-4 text-center text-sm font-semibold"
              >
                {error.message}
              </p>
            )}

            <p
              className="mb-0 mt-6 text-base text-[#4A5468]"
              aria-live="polite"
            >
              {busy ? (
                "نتأكد…"
              ) : cooldown > 0 ? (
                <span data-testid="otp-cooldown">
                  ما وصلك؟ نرسله مرة ثانية بعد {cooldown} ثانية
                </span>
              ) : (
                <>
                  ما وصلك؟{" "}
                  <button
                    type="button"
                    className="font-bold text-[#57429F] underline underline-offset-4 disabled:opacity-50"
                    data-testid="otp-resend-button"
                    disabled={busy}
                    onClick={() => void send(identifier)}
                  >
                    {expired ? "أرسل رمز جديد" : "أرسله مرة ثانية"}
                  </button>
                </>
              )}
            </p>
          </div>
        )}
      </section>

      {step === "identifier" && (
        <p className="mb-0 mt-7 text-center font-body text-[17px] text-[#4A5468]">
          جاي تلعب مع الشلة؟{" "}
          <Link
            href="/?join=1"
            data-testid="login-join-with-code"
            className="font-bold text-[#57429F]"
          >
            ادخل بالكود بدون حساب
          </Link>
        </p>
      )}
    </>
  );
}

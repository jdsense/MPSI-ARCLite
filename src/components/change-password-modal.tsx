"use client";

import React, { useState, useEffect } from "react";
import { KeyRound, X, Eye, EyeOff, Check, AlertCircle, ShieldCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthRole } from "@/lib/role-store";
import { validatePasswordPolicy } from "@/lib/auth-crypto";
import { getStoredUserAccounts, saveUserAccountsToStorage } from "@/lib/user-store";

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ open, onClose }: ChangePasswordModalProps) {
  const { userId: sessionUserId, role, vendorName, userName } = useAuthRole();

  const [resolvedUserId, setResolvedUserId] = useState<string>(sessionUserId || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrent(false);
    setShowNew(false);
    setErrorMsg(null);

    if (sessionUserId) {
      setResolvedUserId(sessionUserId);
      return;
    }

    // 기존 세션(userId 저장 전 로그인)인 경우 DB 사용자 목록에서 role + vendorName으로 계정 자동 매핑
    fetch("/api/v1/admin/users", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          const list = json.data as any[];
          const norm = (s?: string) => (s || "").replace(/\([^)]*\)|주식회사|\s/g, "").trim().toLowerCase();
          const vNorm = norm(vendorName);

          const exactMatch =
            list.find((u) => u.roleId === role && vNorm && norm(u.vendorName) === vNorm) ||
            list.find((u) => u.roleId === role && u.userName === userName) ||
            list.find((u) => u.roleId === role);

          if (exactMatch?.userId) {
            setResolvedUserId(exactMatch.userId);
          }
        }
      })
      .catch(() => {});
  }, [open, sessionUserId, role, vendorName, userName]);

  if (!open) return null;

  const policyCheck = validatePasswordPolicy(newPassword);
  const isConfirmMatch = confirmPassword.length > 0 && newPassword === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const targetId = resolvedUserId.trim();
    if (!targetId) {
      setErrorMsg("로그인 계정(ID)을 확인할 수 없습니다. 로그아웃 후 다시 로그인해주세요.");
      return;
    }
    if (!currentPassword) {
      setErrorMsg("현재 비밀번호를 입력해주세요.");
      return;
    }
    if (!policyCheck.isValid) {
      setErrorMsg(policyCheck.message);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("새 비밀번호와 비밀번호 확인이 일치하지 않습니다.");
      return;
    }
    if (currentPassword === newPassword) {
      setErrorMsg("새 비밀번호는 현재 비밀번호와 다르게 설정해주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/v1/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: targetId,
          currentPassword,
          newPassword,
        }),
      });
      const json = await res.json().catch(() => ({ success: false, error: `HTTP ${res.status}` }));

      if (!res.ok || !json.success) {
        setErrorMsg(json.error || "비밀번호 변경에 실패했습니다.");
        return;
      }

      // 로컬 사용자 캐시도 즉시 동기화
      if (json.data?.passwordHash) {
        const stored = getStoredUserAccounts();
        const updated = stored.map((u) =>
          u.userId.toLowerCase() === targetId.toLowerCase()
            ? { ...u, passwordHash: json.data.passwordHash }
            : u
        );
        saveUserAccountsToStorage(updated);
      }

      alert("비밀번호가 성공적으로 변경되었습니다.\n다음 로그인부터 새 비밀번호를 사용해주세요.");
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || "네트워크 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
        {/* 헤더 */}
        <div className="flex items-center justify-between px-4 py-3 bg-zinc-800 text-white">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-amber-400" />
            <h3 className="font-bold text-xs">비밀번호 변경 (본인 인증)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white cursor-pointer"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 본문 폼 */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-xs">
          {/* 현재 로그인 계정 안내 */}
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-zinc-700">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <div className="leading-tight">
                <div className="font-bold text-zinc-900 dark:text-zinc-100">
                  {vendorName || userName}
                </div>
                <div className="text-[11px] text-zinc-500 font-mono">
                  로그인 ID: <b className="text-sky-600 dark:text-sky-400">{resolvedUserId || "확인 중..."}</b>
                </div>
              </div>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-mono font-bold">
              SHA-256
            </span>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-1.5 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 현재 비밀번호 */}
          <div>
            <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              현재 비밀번호 <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Input
                type={showCurrent ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="현재 사용 중인 비밀번호 입력"
                className="h-8 text-xs pr-8 font-mono"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-2 top-2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* 새 비밀번호 */}
          <div>
            <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              새 비밀번호 <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Input
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="영문 + 숫자 + 특수문자 조합 8자 이상"
                className="h-8 text-xs pr-8 font-mono"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-2 top-2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* 새 비밀번호 확인 */}
          <div>
            <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
              새 비밀번호 확인 <span className="text-red-500">*</span>
            </label>
            <Input
              type={showNew ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="새 비밀번호를 한 번 더 입력"
              className="h-8 text-xs font-mono"
              autoComplete="new-password"
            />
          </div>

          {/* 실시간 정책 & 일치 검증 */}
          {newPassword.length > 0 && (
            <div className="p-2.5 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 space-y-1 text-[11px]">
              <div className="flex items-center gap-1.5">
                {policyCheck.isValid ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 text-rose-500" />
                )}
                <span className={policyCheck.isValid ? "text-emerald-700 dark:text-emerald-300 font-semibold" : "text-rose-600 dark:text-rose-400"}>
                  {policyCheck.message} (영문·숫자·특수문자 포함 8자 이상)
                </span>
              </div>
              {confirmPassword.length > 0 && (
                <div className="flex items-center gap-1.5">
                  {isConfirmMatch ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="text-emerald-700 dark:text-emerald-300 font-semibold">새 비밀번호가 일치합니다.</span>
                    </>
                  ) : (
                    <>
                      <X className="h-3.5 w-3.5 text-rose-500" />
                      <span className="text-rose-600 dark:text-rose-400">새 비밀번호가 일치하지 않습니다.</span>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 버튼 영역 */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t dark:border-zinc-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-8 text-xs px-3"
            >
              취소
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="h-8 text-xs px-4 bg-sky-600 hover:bg-sky-700 text-white font-bold gap-1.5"
            >
              {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              비밀번호 변경
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

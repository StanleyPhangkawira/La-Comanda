import React, { useEffect, useRef, useState } from 'react';
import { Cloud, CloudOff, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { useFirebaseAuth } from '../firebase/FirebaseAuthContext';
import { soundFX } from '../utils/sound';

interface AccountSyncControlProps {
  variant: 'desktop-pill' | 'mobile-icon' | 'settings-card';
}

const GoogleMarkSVG: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
    />
    <path
      fill="#34A853"
      d="M3.6 7.4l3.2 2.3C7.7 7.6 9.7 6 12 6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 8.2 2.5 4.9 4.6 3.6 7.4z"
    />
    <path
      fill="#FBBC05"
      d="M12 21.5c2.6 0 4.8-.9 6.4-2.3l-3-2.5c-.8.6-1.9 1-3.4 1-2.7 0-5-1.8-5.8-4.3l-3.2 2.5C4.5 19.3 8 21.5 12 21.5z"
    />
    <path
      fill="#4285F4"
      d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.2-1 2.2-2.1 2.9l3 2.5c1.8-1.6 2.7-4.1 2.7-7.7z"
    />
  </svg>
);

function getShortFirstName(displayName: string | null | undefined, email: string | null | undefined): string {
  const name = (displayName || '').trim();
  if (name) return name.split(/\s+/)[0].slice(0, 14);
  if (email) return email.split('@')[0].slice(0, 14);
  return 'Chef';
}

function getInitial(displayName: string | null | undefined, email: string | null | undefined): string {
  const src = (displayName || email || 'C').trim();
  return src.charAt(0).toUpperCase();
}

export const AccountSyncControl: React.FC<AccountSyncControlProps> = ({ variant }) => {
  const {
    user,
    authReady,
    isSigningIn,
    syncStatus,
    syncError,
    signInWithGoogle,
    signOutAccount,
    syncNow,
  } = useFirebaseAuth();

  const [popoverOpen, setPopoverOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!popoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [popoverOpen]);

  const firstName = getShortFirstName(user?.displayName, user?.email);
  const initial = getInitial(user?.displayName, user?.email);
  const hasAvatar = Boolean(user?.photoURL && !imgFailed);

  const renderAvatar = (sizeClass: string) =>
    hasAvatar ? (
      <img
        src={user?.photoURL || ''}
        alt={firstName}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-[#FDE68A]/50 shrink-0`}
      />
    ) : (
      <span
        className={`${sizeClass} rounded-full bg-gradient-to-b from-[#FDE68A] to-[#E59835] text-[#2A1824] font-display font-bold text-[11px] flex items-center justify-center shrink-0`}
      >
        {initial}
      </span>
    );

  if (variant === 'settings-card') {
    return (
      <div className="bg-[#F4EBD9] rounded-xl p-2 border border-[#DFCEB2] space-y-1.5">
        {!user ? (
          <button
            type="button"
            disabled={!authReady || isSigningIn}
            onClick={() => {
              soundFX.playUiClick();
              void signInWithGoogle();
            }}
            className="w-full py-2 px-3 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#EFE4D1] hover:brightness-[1.02] active:translate-y-[2px] text-[#2A1824] shadow-[0_3px_0_#BEA986] font-display font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isSigningIn ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2E856E]" />
            ) : (
              <GoogleMarkSVG className="w-4 h-4 shrink-0" />
            )}
            <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {renderAvatar('w-7 h-7')}
              <div className="min-w-0">
                <div className="font-display font-bold text-xs text-[#2A1824] truncate leading-tight">
                  {user.displayName || firstName}
                </div>
                <div className="text-[10px] font-mono font-bold text-[#2E856E] inline-flex items-center gap-1">
                  {syncStatus === 'syncing' ? (
                    <>
                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                      <span>Syncing</span>
                    </>
                  ) : syncStatus === 'error' ? (
                    <span className="text-rose-700 inline-flex items-center gap-1">
                      <CloudOff className="w-2.5 h-2.5" />
                      <span>Retry Sync</span>
                    </span>
                  ) : (
                    <>
                      <Cloud className="w-2.5 h-2.5" />
                      <span>Cloud Connected</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  void syncNow();
                }}
                title="Sync now"
                aria-label="Sync cloud save now"
                className="w-7 h-7 rounded-lg bg-gradient-to-b from-[#E7F8F3] to-[#C6ECE2] text-[#143D33] shadow-[0_2px_0_#469A90] active:translate-y-[1px] flex items-center justify-center cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiBack();
                  void signOutAccount();
                }}
                title="Sign out"
                aria-label="Sign out of Google account"
                className="w-7 h-7 rounded-lg bg-gradient-to-b from-[#FCE8EC] to-[#F6CBD5] text-[#881337] shadow-[0_2px_0_#C08497] active:translate-y-[1px] flex items-center justify-center cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
        {syncError && (
          <div className="text-[10px] font-display font-bold text-rose-800 bg-[#FCE8EC] px-2 py-1 rounded-lg whitespace-normal break-words leading-snug">
            {syncError}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      {!user ? (
        variant === 'desktop-pill' ? (
          <button
            type="button"
            disabled={!authReady || isSigningIn}
            onClick={() => {
              soundFX.playUiClick();
              void signInWithGoogle();
            }}
            title="Sign in with Google to sync your progress"
            className="h-9 px-3 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#F1E4CC] hover:brightness-105 text-[#2A1824] border border-[#FDE68A]/50 font-display font-bold text-xs flex items-center gap-2 transition-all cursor-pointer active:translate-y-[2px] shadow-[0_4px_0_rgba(18,8,15,0.65)] disabled:opacity-60"
          >
            {isSigningIn ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2E856E]" />
            ) : (
              <GoogleMarkSVG className="w-4 h-4 shrink-0" />
            )}
            <span>{isSigningIn ? 'Signing in...' : 'Sign In'}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={!authReady || isSigningIn}
            onClick={() => {
              soundFX.playUiClick();
              void signInWithGoogle();
            }}
            aria-label="Sign in with Google"
            title="Sign in with Google"
            className="w-9 h-9 rounded-full bg-gradient-to-b from-[#FFFDF7] to-[#EFE2C6] text-[#2A1824] shadow-[0_3px_0_#1E1018,inset_0_1px_0_rgba(255,255,255,0.8)] active:translate-y-[2px] flex items-center justify-center cursor-pointer disabled:opacity-60"
          >
            {isSigningIn ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#2E856E]" />
            ) : (
              <GoogleMarkSVG className="w-4 h-4" />
            )}
          </button>
        )
      ) : (
        <>
          {variant === 'desktop-pill' ? (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setPopoverOpen((prev) => !prev);
              }}
              title="Connected Google Account"
              className="h-9 pl-1.5 pr-3 rounded-xl bg-[#3A2230]/90 hover:brightness-110 backdrop-blur-md border border-[#83D6CB]/35 text-[#FFFDF7] font-display font-bold text-xs flex items-center gap-2 transition-all cursor-pointer active:translate-y-[2px] shadow-[0_4px_0_rgba(18,8,15,0.65)]"
            >
              {renderAvatar('w-6 h-6')}
              <span className="max-w-[90px] truncate">{firstName}</span>
              {syncStatus === 'syncing' ? (
                <Loader2 className="w-3 h-3 animate-spin text-[#FDE68A]" />
              ) : (
                <Cloud className="w-3.5 h-3.5 text-[#4ADE80]" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setPopoverOpen((prev) => !prev);
              }}
              aria-label="Google account and cloud save"
              className="relative w-9 h-9 rounded-full bg-gradient-to-b from-[#5A3A4A] to-[#412836] shadow-[0_3px_0_#1E1018] ring-2 ring-[#4ADE80]/70 active:translate-y-[2px] flex items-center justify-center cursor-pointer"
            >
              {renderAvatar('w-7 h-7')}
            </button>
          )}

          {popoverOpen && (
            <div className="absolute right-0 top-full mt-2 w-[230px] z-50 cozy-slab-plum rounded-[18px] p-1.5 shadow-[0_14px_30px_rgba(16,7,13,0.65)]">
              <div className="cozy-slab-cream rounded-[13px] p-2.5 text-[#2A1824] space-y-2">
                <div className="flex items-center gap-2 pb-1.5 border-b border-dashed border-[#DFCEB2]">
                  {renderAvatar('w-8 h-8')}
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs truncate">
                      {user.displayName || firstName}
                    </div>
                    <div className="text-[10px] font-mono font-bold text-[#2E856E] inline-flex items-center gap-1">
                      <Cloud className="w-2.5 h-2.5" />
                      <span>{syncStatus === 'syncing' ? 'Syncing...' : 'Cloud Synced'}</span>
                    </div>
                  </div>
                </div>

                {syncError && (
                  <div className="text-[10px] font-display font-bold text-rose-800 bg-[#FCE8EC] px-2 py-1 rounded-lg">
                    {syncError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      void syncNow();
                    }}
                    className="py-1.5 px-2 rounded-xl bg-gradient-to-b from-[#E7F8F3] to-[#C6ECE2] text-[#143D33] shadow-[0_2px_0_#469A90] active:translate-y-[1px] font-display font-bold text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                    <span>Sync</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiBack();
                      setPopoverOpen(false);
                      void signOutAccount();
                    }}
                    className="py-1.5 px-2 rounded-xl bg-gradient-to-b from-[#FCE8EC] to-[#F6CBD5] text-[#881337] shadow-[0_2px_0_#C08497] active:translate-y-[1px] font-display font-bold text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

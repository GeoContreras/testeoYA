import React, {useState} from 'react';
import {detectFaviconUrl, getAppInitials, validateExternalHttpsUrl} from '../../utils/urlSafety';

interface AppLogoProps {
  name: string;
  targetUrl: string;
  logoUrl: string | null;
  size?: number;
}

export const AppLogo: React.FC<AppLogoProps> = ({name, targetUrl, logoUrl, size = 36}) => {
  const [failed, setFailed] = useState(false);
  const logoValidation = logoUrl ? validateExternalHttpsUrl(logoUrl) : null;
  const safeLogoUrl = logoValidation?.valid ? logoValidation.normalized : null;
  const src = safeLogoUrl || detectFaviconUrl(targetUrl);
  const initials = getAppInitials(name);
  const radiusClass = size >= 36 ? 'rounded-xl' : 'rounded-lg';

  if (!src || failed) {
    return (
      <div
        style={{width: size, height: size}}
        className={`shrink-0 ${radiusClass} border border-[var(--border-hairline)] bg-[var(--bg-subtle)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] select-none`}
        aria-hidden="true"
      >
        {initials}
      </div>
    );
  }

  return (
    <div
      style={{width: size, height: size}}
      className={`shrink-0 ${radiusClass} border border-[var(--border-hairline)] bg-[var(--bg-subtle)] flex items-center justify-center overflow-hidden`}
    >
      <img
        src={src}
        alt={`Logo de ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

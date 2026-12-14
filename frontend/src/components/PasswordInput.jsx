import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function PasswordInput({
  id,
  value,
  onChange,
  placeholder = '••••••••',
  required = false,
  className = '',
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="relative mt-1.5">
      <input
        id={id}
        type={showPassword ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className={`w-full rounded-xl border border-white/10 bg-[#1F222A] px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-amber-500/25 ${className}`}
      />
      <button
        type="button"
        aria-label={showPassword ? 'Hide value' : 'Show value'}
        title={showPassword ? 'Hide password' : 'Show password'}
        onClick={() => setShowPassword((prev) => !prev)}
        className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 transition hover:text-white"
      >
        {showPassword ? (
          <EyeOff className="h-4 w-4" />
        ) : (
          <Eye className="h-4 w-4" />
        )}
      </button>
    </div>
  );
}

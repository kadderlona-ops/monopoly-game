import React from 'react';
import { CarFront, Crown, Dog, HardHat, Rocket, Ship } from 'lucide-react';
import { TokenType } from '../shared/types';

interface TokenBadgeProps {
  tokenId?: TokenType;
  color: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export const TokenBadge: React.FC<TokenBadgeProps> = ({
  tokenId = 'car',
  color,
  size = 'sm',
  className = '',
}) => {
  const iconCls =
    size === 'xs'
      ? 'w-3 h-3'
      : size === 'sm'
      ? 'w-3.5 h-3.5'
      : size === 'lg'
      ? 'w-6 h-6'
      : 'w-4 h-4';

  const boxCls =
    size === 'xs'
      ? 'w-5 h-5 rounded-md'
      : size === 'sm'
      ? 'w-6 h-6 rounded-lg'
      : size === 'lg'
      ? 'w-11 h-11 rounded-xl'
      : 'w-8 h-8 rounded-lg';

  const Icon = (() => {
    switch (tokenId) {
      case 'car':
        return CarFront;
      case 'tophat':
        return HardHat;
      case 'ship':
        return Ship;
      case 'dog':
        return Dog;
      case 'rocket':
        return Rocket;
      case 'crown':
        return Crown;
      default:
        return CarFront;
    }
  })();

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 text-white shadow-sm border border-white/25 ${boxCls} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${color}, #10172A)`,
      }}
      aria-hidden="true"
    >
      <Icon className={iconCls} />
    </span>
  );
};

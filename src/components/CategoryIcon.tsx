import React from 'react';
import {
  Carrot,
  Droplets,
  GlassWater,
  Home,
  Tag,
  UtensilsCrossed,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react';
import { CategoryId, CategoryMeta } from '../types';

interface CategoryIconProps {
  category: CategoryId;
  size?: number;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ category, size = 18 }) => {
  const props = { size, strokeWidth: 2, 'aria-hidden': true as const };
  switch (category) {
    case 'rent':
      return <Home {...props} />;
    case 'wifi':
      return <Wifi {...props} />;
    case 'maintenance':
      return <Wrench {...props} />;
    case 'electricity':
      return <Zap {...props} />;
    case 'water':
      return <Droplets {...props} />;
    case 'vegetables':
      return <Carrot {...props} />;
    case 'drinking_water':
      return <GlassWater {...props} />;
    case 'meals':
      return <UtensilsCrossed {...props} />;
    default:
      return <Tag {...props} />;
  }
};

export const CategoryBadge: React.FC<{
  category: CategoryId;
  meta?: CategoryMeta;
  size?: number;
  boxSize?: number;
}> = ({ category, meta, size = 18, boxSize = 38 }) => {
  const bg = meta?.bgLight || '#E6F4F1';
  const color = meta?.color || '#0F766E';
  return (
    <span
      style={{
        width: boxSize,
        height: boxSize,
        borderRadius: 12,
        backgroundColor: bg,
        color,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      <CategoryIcon category={category} size={size} />
    </span>
  );
};

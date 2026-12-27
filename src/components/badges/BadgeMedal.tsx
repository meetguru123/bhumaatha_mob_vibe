import React, { useId } from 'react';
import Svg, { ClipPath, Defs, G, Image as SvgImage, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { badgeArt, type BadgeDesign, type Layer } from './badgeArt';

/** A badge drawn as a metal medal (same artwork as the admin panel). A team-uploaded picture replaces the symbol. */
export const BadgeMedal: React.FC<{ badge: BadgeDesign & { imageUrl?: string | null }; size: number }> = ({ badge, size }) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const art = badgeArt(badge);
  const fill = (l: Layer): string => {
    switch (l.paint) {
      case 'shadow': return '#000';
      case 'rim': return `url(#${id}rim)`;
      case 'bevel': return `url(#${id}bev)`;
      case 'face': return `url(#${id}face)`;
      case 'ribbon': return art.face[0];
      case 'ribbonDark': return art.face[1];
      case 'stripe': return art.rim[0];
      case 'shine': return '#fff';
      case 'leaf': return art.rim[1];
      case 'leafDark': return art.rim[2];
    }
  };
  const draw = (l: Layer, i: number) => <Path key={i} d={l.d} fill={fill(l)} opacity={l.opacity} />;
  const h = (size * art.height) / art.width;
  return (
    <Svg viewBox={art.viewBox} width={size} height={h}>
      <Defs>
        <LinearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={art.rim[0]} />
          <Stop offset="0.45" stopColor={art.rim[1]} />
          <Stop offset="1" stopColor={art.rim[2]} />
        </LinearGradient>
        <LinearGradient id={`${id}bev`} x1="1" y1="1" x2="0" y2="0">
          <Stop offset="0" stopColor={art.rim[0]} />
          <Stop offset="0.5" stopColor={art.rim[1]} />
          <Stop offset="1" stopColor={art.rim[2]} />
        </LinearGradient>
        <RadialGradient id={`${id}face`} cx="38%" cy="30%" r="85%">
          <Stop offset="0" stopColor={art.face[0]} />
          <Stop offset="1" stopColor={art.face[1]} />
        </RadialGradient>
        <ClipPath id={`${id}clip`}>
          <Path d={art.facePath} />
        </ClipPath>
      </Defs>
      {art.layers.filter(l => l.paint !== 'shine').map(draw)}
      {badge.imageUrl ? (
        <SvgImage
          href={{ uri: badge.imageUrl }}
          x={art.faceBox.x}
          y={art.faceBox.y}
          width={art.faceBox.size}
          height={art.faceBox.size}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${id}clip)`}
        />
      ) : (
        <G>
          <Path d={art.symbol.path} fill="#000" opacity={0.28} transform={`translate(${art.symbol.x} ${art.symbol.y + 1.5}) scale(${art.symbol.scale})`} />
          <Path d={art.symbol.path} fill="#fff" transform={`translate(${art.symbol.x} ${art.symbol.y}) scale(${art.symbol.scale})`} />
        </G>
      )}
      {art.layers.filter(l => l.paint === 'shine').map(draw)}
    </Svg>
  );
};

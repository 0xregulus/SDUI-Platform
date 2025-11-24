import React from "react";

export type NativeProps = { children?: React.ReactNode } & Record<string, any>;

export const Screen: React.FC<NativeProps> = ({ children, ...rest }) => <>{children}</>;
export const Section: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const Hero: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const HeroCompact: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const Button: React.FC<NativeProps> = ({ children, ...rest }) => <>{children ?? rest["label"]}</>;
export const List: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const ListV2: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const Tile: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const Banner: React.FC<NativeProps> = ({ children, ...rest }) => <>{children ?? rest["message"]}</>;
export const Card: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const Form: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const Input: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const BentoGrid: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const BentoGridItem: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const AttractButton: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const HoldButton: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const Loader: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const CurrencyTransfer: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const ProfileDropdown: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const Toolbar: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const SmoothTab: React.FC<NativeProps> = ({ children }) => <>{children}</>;
export const SmoothDrawer: React.FC<NativeProps> = ({ children }) => <>{children}</>;

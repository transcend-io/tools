/** Module tab keys aligned with the consent deploy review modal. */
export const ConsentDeployModuleKey = {
  Core: 'core',
  Scripts: 'scripts',
  Tcf: 'tcf',
  NativeApp: 'nativeApp',
  Messages: 'messages',
  Stylesheet: 'stylesheet',
  UiV2Messages: 'uiV2Messages',
  UiV2Themes: 'uiV2Themes',
} as const;

/** Values of {@link ConsentDeployModuleKey}. */
export type ConsentDeployModuleKeyValue =
  (typeof ConsentDeployModuleKey)[keyof typeof ConsentDeployModuleKey];

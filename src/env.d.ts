declare namespace NodeJS {
  interface ProcessEnv {
    NODE_ENV: string;
    VUE_ROUTER_MODE: 'hash' | 'history' | 'abstract' | undefined;
    VUE_ROUTER_BASE: string | undefined;
    URL_API: string | undefined;
    LOGIN_URL?: string | undefined;
    lOGIN_URL: string | undefined;
  }
}

declare module '*.webm' {
  const src: string;
  export default src;
}

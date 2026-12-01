import { CSP_NONCE, inject, mergeApplicationConfig, ApplicationConfig, REQUEST_CONTEXT } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // Per-request nonce generated in server.ts; Angular stamps it on its inline scripts/styles so the
    // strict Content-Security-Policy lets them run.
    { provide: CSP_NONCE, useFactory: () => (inject(REQUEST_CONTEXT, { optional: true }) as { nonce?: string } | null)?.nonce ?? null },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);

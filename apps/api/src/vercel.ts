import { createHttpServer } from './http-server';

/** Vercel's entry point: it calls the exported server itself, so nothing listens here. */
export default createHttpServer().server;

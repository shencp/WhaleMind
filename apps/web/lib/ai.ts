import {
  createImaKnowledgeFromEnv,
  createModelGatewayFromEnv,
  type ImaKnowledgeProvider,
  type ModelGateway
} from "@/lib/core";
import { getStore, WORKSPACE_ID } from "./workbench";
import { getServerEnv } from "./env";

declare global {
  // eslint-disable-next-line no-var
  var __jingmotoModelGateway: ModelGateway | undefined;
}

/** Server-only ordered model gateway. Never import this from a client component. */
export function getModelGateway(): ModelGateway {
  if (!globalThis.__jingmotoModelGateway) {
    globalThis.__jingmotoModelGateway = createModelGatewayFromEnv({
      env: getServerEnv(),
      sink: getStore(),
      workspaceId: WORKSPACE_ID
    });
  }
  return globalThis.__jingmotoModelGateway;
}

export function getKnowledgeProvider(): ImaKnowledgeProvider {
  return createImaKnowledgeFromEnv({ env: getServerEnv() });
}

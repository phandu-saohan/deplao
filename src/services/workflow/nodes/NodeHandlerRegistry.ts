export interface WorkflowNodeExecutionContext {
  workflowId: string;
  executionId: string;
  nodeId: string;
  nodeType: string;
  config: Record<string, any>;
  variables: Record<string, any>;
  triggerData: Record<string, any>;
}

export type WorkflowNodeHandler = (
  ctx: WorkflowNodeExecutionContext
) => Promise<Record<string, any> | void>;

/**
 * Modular registry for Workflow node handlers.
 * Allows WorkflowEngineService to delegate domain node types (Zalo, FB, TG,
 * POS, Shipping, AI, Logic) to decoupled handler modules.
 */
export class NodeHandlerRegistry {
  private readonly handlers = new Map<string, WorkflowNodeHandler>();

  register(nodeType: string, handler: WorkflowNodeHandler): this {
    this.handlers.set(nodeType, handler);
    return this;
  }

  registerMany(entries: Record<string, WorkflowNodeHandler>): this {
    for (const [nodeType, handler] of Object.entries(entries)) {
      this.handlers.set(nodeType, handler);
    }
    return this;
  }

  has(nodeType: string): boolean {
    return this.handlers.has(nodeType);
  }

  get(nodeType: string): WorkflowNodeHandler | undefined {
    return this.handlers.get(nodeType);
  }

  listTypes(): string[] {
    return [...this.handlers.keys()];
  }

  async execute(ctx: WorkflowNodeExecutionContext): Promise<Record<string, any> | void> {
    const handler = this.handlers.get(ctx.nodeType);
    if (!handler) {
      throw new Error(`No workflow node handler registered for type "${ctx.nodeType}"`);
    }
    return handler(ctx);
  }
}

import { NodeHandlerRegistry } from '../../services/workflow/nodes/NodeHandlerRegistry';

describe('NodeHandlerRegistry', () => {
  it('registers, lists, and executes handlers by nodeType', async () => {
    const registry = new NodeHandlerRegistry();
    registry.registerMany({
      'data.echo': async (ctx) => ({ echoed: ctx.config.text }),
      'logic.noop': async () => {},
    });

    expect(registry.has('data.echo')).toBe(true);
    expect(registry.has('unknown.node')).toBe(false);
    expect(registry.listTypes()).toEqual(['data.echo', 'logic.noop']);

    const out = await registry.execute({
      workflowId: 'wf-1',
      executionId: 'exec-1',
      nodeId: 'n-1',
      nodeType: 'data.echo',
      config: { text: 'hello' },
      variables: {},
      triggerData: {},
    });
    expect(out).toEqual({ echoed: 'hello' });
  });

  it('throws a clear error for unregistered node types', async () => {
    const registry = new NodeHandlerRegistry();
    await expect(
      registry.execute({
        workflowId: 'wf-1',
        executionId: 'exec-1',
        nodeId: 'n-1',
        nodeType: 'missing.type',
        config: {},
        variables: {},
        triggerData: {},
      })
    ).rejects.toThrow('No workflow node handler registered for type "missing.type"');
  });
});

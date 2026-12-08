describe('F01 Test Runner Smoke Gate', () => {
  it('executes TypeScript strict assertions cleanly', () => {
    const sum = (a: number, b: number): number => a + b;
    expect(sum(24, 18)).toBe(42);
  });
});

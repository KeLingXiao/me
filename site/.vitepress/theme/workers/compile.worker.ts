import ts from 'typescript';
self.onmessage = ({data}) => {
  try {
    const result = ts.transpileModule(data.input, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.None,
      },
      reportDiagnostics: true,
    });
    const errors =
      result.diagnostics?.filter(
        (item) => item.category === ts.DiagnosticCategory.Error,
      ) || [];
    if (errors.length)
      throw new Error(
        errors
          .map((item) =>
            ts.flattenDiagnosticMessageText(item.messageText, '\n'),
          )
          .join('\n'),
      );
    self.postMessage({id: data.id, result: result.outputText});
  } catch (error) {
    self.postMessage({id: data.id, error: String(error)});
  }
};

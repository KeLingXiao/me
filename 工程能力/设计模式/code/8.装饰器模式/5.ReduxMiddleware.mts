type Dispatch = (aciton: string) => void;

const dispatch: Dispatch = (action) => {
  console.log("执行状态更新:", action);
};

// 日志增强
function withLogger(next: Dispatch): Dispatch {
  return (action) => {
    console.log("开始:", action);
    next(action);
    console.log("结束:", action);
  };
}

// 性能统计增强
function withTiming(next: Dispatch): Dispatch {
  return (action) => {
    const start = performance.now();

    try {
      next(action);
    } finally {
      console.log("耗时:", performance.now() - start);
    }
  };
}

const enhancedDispatch = withLogger(withTiming(dispatch));

enhancedDispatch("ADD");

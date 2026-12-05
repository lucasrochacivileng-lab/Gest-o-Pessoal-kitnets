import { useEffect, useRef } from 'react';
import HighchartsReact from 'highcharts-react-official';
import { ensureHighcharts } from './highchartsSetup.js';

const Highcharts = ensureHighcharts();

export function HighchartBox({ options, className = '', minHeight }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;

    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        chartRef.current?.chart?.reflow();
      });
    });

    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`w-full min-w-0 overflow-hidden ${className}`}
      style={minHeight ? { minHeight } : undefined}
    >
      <HighchartsReact
        ref={chartRef}
        highcharts={Highcharts}
        options={options}
        containerProps={{ className: 'w-full' }}
      />
    </div>
  );
}

export default HighchartBox;

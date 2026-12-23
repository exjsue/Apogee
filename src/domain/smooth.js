// Used by the exercise demos (exercise-demos.js, exercise-demos-pulls.js). Pure.
// A smooth way through values at given moments: no corner at any of them, and never beyond the values on either side.
export function smooth(moments, values, k) {
  const last = moments.length - 1;
  let i = 0;
  while (i < last - 1 && k > moments[i + 1]) i++;
  const slope = (n) => (values[n + 1] - values[n]) / (moments[n + 1] - moments[n]);
  const speed = (n) => {
    if (n === 0) return slope(0);
    if (n === last) return slope(last - 1);
    const [a, b] = [slope(n - 1), slope(n)];
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  };
  const long = moments[i + 1] - moments[i], t = (k - moments[i]) / long, u = 1 - t;
  return values[i] * u * u * (1 + 2 * t) + values[i + 1] * t * t * (3 - 2 * t) + long * t * u * (speed(i) * u - speed(i + 1) * t);
}

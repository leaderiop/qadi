# @qadi/devtools-ui

The Qadi devtools dock as an island: one mount into an open shadow root on any element,
built over the headless dock model of [`@qadi/devtools`](https://www.npmjs.com/package/@qadi/devtools).

This package is not published yet. `mountDevtools(element, options)` mounts the dock, rendered with React 19
(the renderer the island's pre-registered comparison selected, ADR-QD-242), and returns a handle with `configure`
and `unmount`. `react` and `react-dom` are required peers. The dock's tabs fill in over the plans that follow, so a
tab panel is an empty frame until its plan lands.

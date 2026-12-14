// The site's signature chart: live Bayesian inference (Gaussian process regression).
// The dots are data, the line is the posterior mean, the bands hold 50% and 95% of the posterior.
(function () {
    var SVG = 'http://www.w3.org/2000/svg';
    var GRID = 121, Y_MAX = 2.15, MAX_POINTS = 40;
    var LENGTH = 0.12, AMPLITUDE = 1, NOISE = 0.14;

    // Growth that levels off, like the bacteria in the research section
    function truth(x) {
        return -1.1 + 2 / (1 + Math.exp(-(x - 0.3) / 0.07));
    }

    // Positions and noise are fixed, so the opening is the same on every visit.
    // The right-hand side stays empty: without data, the band opens up.
    var OPENING = [
        [0.06, 0.05], [0.52, -0.1], [0.27, 0.08], [0.4, 0.11], [0.17, -0.09],
        [0.63, 0.1], [0.34, -0.07], [0.46, 0.05], [0.7, -0.08]
    ].map(function (p) { return { x: p[0], y: truth(p[0]) + p[1] }; });

    function kernel(a, b) {
        var d = (a - b) / LENGTH;
        return AMPLITUDE * AMPLITUDE * Math.exp(-0.5 * d * d);
    }

    // Posterior mean and standard deviation on the grid, by Cholesky factorisation
    function infer(points) {
        var n = points.length, L = [], z = [], mean = [], sd = [], i, j, k, g, sum;
        for (i = 0; i < n; i++) {
            L.push([]);
            for (j = 0; j <= i; j++) {
                sum = kernel(points[i].x, points[j].x) + (i === j ? NOISE * NOISE : 0);
                for (k = 0; k < j; k++) { sum -= L[i][k] * L[j][k]; }
                L[i][j] = i === j ? Math.sqrt(sum) : sum / L[j][j];
            }
            sum = points[i].y;
            for (k = 0; k < i; k++) { sum -= L[i][k] * z[k]; }
            z.push(sum / L[i][i]);
        }
        for (g = 0; g < GRID; g++) {
            var x = g / (GRID - 1), v = [], m = 0, variance = AMPLITUDE * AMPLITUDE;
            for (i = 0; i < n; i++) {
                sum = kernel(points[i].x, x);
                for (k = 0; k < i; k++) { sum -= L[i][k] * v[k]; }
                v.push(sum / L[i][i]);
                m += v[i] * z[i];
                variance -= v[i] * v[i];
            }
            mean.push(m);
            sd.push(Math.sqrt(Math.max(variance, 0)));
        }
        return { mean: mean, sd: sd };
    }

    function element(name, className, parent) {
        var el = document.createElementNS(SVG, name);
        if (className) { el.setAttribute('class', className); }
        parent.appendChild(el);
        return el;
    }

    function setup(root) {
        var svg = root.querySelector('svg');
        var still = root.hasAttribute('data-still') ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var wide = element('path', 'posterior-95', svg);
        var narrow = element('path', 'posterior-50', svg);
        var line = element('path', 'posterior-mean', svg);
        var dots = element('g', 'posterior-data', svg);
        var points = [], shown = infer(points), frame = null, timer = null, width = 0, height = 0;

        function px(x) { return x * width; }
        function py(y) { return (1 - (y + Y_MAX) / (2 * Y_MAX)) * height; }

        function band(state, factor) {
            var top = [], bottom = [];
            state.mean.forEach(function (m, g) {
                var x = px(g / (GRID - 1)).toFixed(1);
                top.push(x + ' ' + py(m + factor * state.sd[g]).toFixed(1));
                bottom.unshift(x + ' ' + py(m - factor * state.sd[g]).toFixed(1));
            });
            return 'M' + top.concat(bottom).join('L') + 'Z';
        }

        function draw() {
            wide.setAttribute('d', band(shown, 1.96));
            narrow.setAttribute('d', band(shown, 0.674));
            line.setAttribute('d', 'M' + shown.mean.map(function (m, g) {
                return px(g / (GRID - 1)).toFixed(1) + ' ' + py(m).toFixed(1);
            }).join('L'));
            while (dots.childNodes.length > points.length) { dots.removeChild(dots.lastChild); }
            while (dots.childNodes.length < points.length) { element('circle', '', dots).setAttribute('r', 4.5); }
            points.forEach(function (p, i) {
                dots.childNodes[i].setAttribute('cx', px(p.x).toFixed(1));
                dots.childNodes[i].setAttribute('cy', py(p.y).toFixed(1));
            });
        }

        // Move smoothly from the old belief to the new one
        function update() {
            var from = shown, to = infer(points), start = null;
            window.cancelAnimationFrame(frame);
            if (still) { shown = to; draw(); return; }
            frame = window.requestAnimationFrame(function step(now) {
                if (start === null) { start = now; }
                var t = Math.min((now - start) / 450, 1), e = 1 - Math.pow(1 - t, 3);
                var mix = function (a, b) { return a.map(function (v, i) { return v + (b[i] - v) * e; }); };
                shown = { mean: mix(from.mean, to.mean), sd: mix(from.sd, to.sd) };
                draw();
                if (t < 1) { frame = window.requestAnimationFrame(step); }
            });
        }

        function add(point) {
            if (points.length < MAX_POINTS) { points.push(point); update(); }
        }

        function play() {
            window.clearInterval(timer);
            points = [];
            if (still) { points = OPENING.slice(); update(); return; }
            update();
            var next = 0;
            timer = window.setInterval(function () {
                add(OPENING[next++]);
                if (next === OPENING.length) { window.clearInterval(timer); timer = null; }
            }, 420);
        }

        // Skip to the end of the opening if someone starts using the chart
        function finishOpening() {
            if (timer === null) { return; }
            window.clearInterval(timer);
            timer = null;
            points = OPENING.slice();
        }

        function resize() {
            var box = svg.getBoundingClientRect();
            if (!box.width || (box.width === width && box.height === height)) { return; }
            width = box.width;
            height = box.height;
            svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
            draw();
        }

        window.addEventListener('resize', resize);
        resize();

        if (root.hasAttribute('data-still')) {
            points = OPENING.slice();
            update();
            return;
        }

        svg.addEventListener('click', function (event) {
            var box = svg.getBoundingClientRect();
            finishOpening();
            add({
                x: (event.clientX - box.left) / box.width,
                y: (1 - (event.clientY - box.top) / box.height) * 2 * Y_MAX - Y_MAX
            });
        });

        // Measure where the model is least certain, the most informative place to look
        root.querySelector('.posterior-add').addEventListener('click', function () {
            finishOpening();
            var sd = infer(points).sd, best = 0;
            sd.forEach(function (s, g) { if (s > sd[best]) { best = g; } });
            var x = Math.min(Math.max(best / (GRID - 1), 0.02), 0.98);
            add({ x: x, y: truth(x) + (Math.random() - 0.5) * 2 * NOISE });
        });
        root.querySelector('.posterior-reset').addEventListener('click', play);

        if (!('IntersectionObserver' in window)) { play(); return; }
        var seen = new IntersectionObserver(function (entries) {
            if (entries.some(function (e) { return e.isIntersecting; })) {
                seen.disconnect();
                play();
            }
        }, { threshold: 0.3 });
        seen.observe(svg);
    }

    Array.prototype.forEach.call(document.querySelectorAll('.posterior'), setup);
})();

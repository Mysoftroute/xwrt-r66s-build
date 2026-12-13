'use strict';
'require baseclass';
'require fs';

/*
 * Overview panel: live CPU frequency / temperature / usage and per-interface
 * network traffic.
 *
 * Data comes from /usr/libexec/xwrt-sensor-info (read-only collector emitting
 * one line of JSON). CPU usage and interface rates are derived from two
 * consecutive samples, so this panel stores the previous sample and timestamp
 * across polls. The LuCI overview page calls load() on every refresh, which is
 * what makes the numbers live.
 */

var SENSOR_CMD = '/usr/libexec/xwrt-sensor-info';

// Aggregate /proc/stat cpu line fields emitted by the collector:
// user nice system idle iowait irq softirq steal
var IDLE = 3, IOWAIT = 4;

function readSensors() {
	return fs.exec(SENSOR_CMD).then(function(res) {
		if (!res || res.code !== 0 || !res.stdout)
			return null;

		try {
			return JSON.parse(res.stdout);
		}
		catch (e) {
			return null;
		}
	}).catch(function() {
		return null;
	});
}

// Busy percentage between two jiffy samples. I/O wait counts as idle.
// Identical samples cannot be used, so null is returned.
function usage(prev, cur) {
	if (!Array.isArray(prev) || !Array.isArray(cur))
		return null;

	var total = 0, idle = 0;

	for (var i = 0; i < cur.length; i++) {
		var delta = Math.max(0, cur[i] - (prev[i] || 0));
		total += delta;
		if (i == IDLE || i == IOWAIT)
			idle += delta;
	}

	if (total <= 0)
		return null;

	return Math.max(0, Math.min(100, 100 * (total - idle) / total));
}

// Per-interface byte counters -> bytes per second.
function netRates(prev, cur, seconds) {
	var out = [];

	if (!Array.isArray(prev) || !Array.isArray(cur) || !(seconds > 0))
		return out;

	var before = {};
	prev.forEach(function(x) { before[x.name] = x; });

	cur.forEach(function(x) {
		var p = before[x.name];
		if (!p || typeof x.rx !== 'number' || typeof x.tx !== 'number')
			return;

		out.push({
			name: x.name,
			rx: Math.max(0, x.rx - (typeof p.rx === 'number' ? p.rx : x.rx)) / seconds,
			tx: Math.max(0, x.tx - (typeof p.tx === 'number' ? p.tx : x.tx)) / seconds
		});
	});

	return out;
}

function humanRate(bytes) {
	if (typeof bytes !== 'number' || !isFinite(bytes))
		return '-';

	var units = [ 'B/s', 'KB/s', 'MB/s', 'GB/s' ];
	var i = 0;

	while (bytes >= 1024 && i < units.length - 1) {
		bytes /= 1024;
		i++;
	}

	return '%.1f %s'.format(bytes, units[i]);
}

function temperature(list) {
	if (!list.length)
		return '-';

	return list.map(function(s) {
		return '%.1f °C'.format(s.celsius);
	}).join(' / ');
}

function frequency(data) {
	var khz = Array.isArray(data.freq_khz) ? data.freq_khz : [];

	if (khz.length) {
		var mhz = khz.map(function(v) { return Math.round(v / 1000); });
		var min = Math.min.apply(null, mhz), max = Math.max.apply(null, mhz);

		if (min == max)
			return '%d MHz'.format(min);

		return '%d - %d MHz'.format(min, max);
	}

	if (data.cpuinfo_mhz)
		return '%d MHz'.format(Math.round(parseFloat(data.cpuinfo_mhz)));

	return '-';
}

function row(label, value) {
	return E('tr', { 'class': 'tr' }, [
		E('td', { 'class': 'td left', 'width': '33%' }, [ label ]),
		E('td', { 'class': 'td left' }, [ value ])
	]);
}

function section(label) {
	return E('tr', { 'class': 'tr' }, [
		E('td', { 'class': 'td left', 'colspan': '2' }, [ E('strong', {}, [ label ]) ])
	]);
}

return baseclass.extend({
	title: 'CPU 与网络实时状态',

	load: function() {
		var self = this;
		var stamp = Date.now();

		return readSensors().then(function(data) {
			if (!data)
				return null;

			self.usage = usage(self.prevStat, data.stat);
			self.prevStat = data.stat;

			self.rates = netRates(self.prevNet, data.net,
				self.prevTime ? (stamp - self.prevTime) / 1000 : 0);
			self.prevNet = data.net;
			self.prevTime = stamp;

			return data;
		});
	},

	render: function(data) {
		if (!data)
			return E('p', {}, [ '无法读取传感器数据。' ]);

		var sensors = Array.isArray(data.sensors) ? data.sensors : [];
		var cpu = sensors.filter(function(s) { return s.cat == 'cpu'; });

		var table = E('table', { 'class': 'table' }, [
			section('CPU'),
			row('CPU 使用率', this.usage == null ? '正在采集…' : [
				E('div', { 'class': 'cbi-progressbar',
					'title': '%.1f%%'.format(this.usage) }, [
					E('div', { 'style': 'width:%.2f%%'.format(this.usage) })
				]),
				E('span', {}, [ ' %.1f%%'.format(this.usage) ])
			]),
			row('CPU 温度', temperature(cpu)),
			row('CPU 频率', frequency(data))
		]);

		table.appendChild(section('网络流量（实时）'));

		var rates = Array.isArray(this.rates) ? this.rates : [];

		if (rates.length)
			rates.forEach(function(n) {
				table.appendChild(row(n.name,
					'↓ %s   ↑ %s'.format(humanRate(n.rx), humanRate(n.tx))));
			});
		else
			table.appendChild(row('接口', '正在采集…'));

		// Sensors that do not belong to the CPU are still worth showing.
		var other = sensors.filter(function(s) { return s.cat != 'cpu'; });

		if (other.length)
			table.appendChild(row('其他传感器',
				other.map(function(s) {
					return '%s %.1f °C'.format(s.name, s.celsius);
				}).join(' / ')));

		return table;
	}
});

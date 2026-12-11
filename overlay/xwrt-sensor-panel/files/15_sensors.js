'use strict';
'require baseclass';
'require fs';

/*
 * 概览页面板：实时显示 CPU 频率、CPU 温度、Wi-Fi 温度和 CPU 使用率。
 *
 * 数据来自 /usr/libexec/xwrt-sensor-info（只读采集脚本，输出一行 JSON）。
 * CPU 使用率由本面板根据两次 /proc/stat 采样做差得出，因此需要在两次轮询
 * 之间保存上一次采样值。概览页每次轮询都会重新调用 load()，这正是数值
 * 能够实时刷新的原因。
 */

var SENSOR_CMD = '/usr/libexec/xwrt-sensor-info';

// 采集脚本输出的 /proc/stat 汇总 cpu 行字段顺序：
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

// 两次 jiffies 采样之间的繁忙占比（百分比）。等待 I/O 计入空闲。
// 两次采样完全一致时无法计算，返回 null。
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

		// 所有核心频率相同时逐个重复没有意义，合并成一个值。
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

return baseclass.extend({
	title: 'CPU 与温度',

	load: function() {
		var self = this;

		return readSensors().then(function(data) {
			if (!data)
				return null;

			self.usage = usage(self.prevStat, data.stat);
			self.prevStat = data.stat;

			return data;
		});
	},

	render: function(data) {
		if (!data)
			return E('p', {}, [ '无法读取传感器数据。' ]);

		var sensors = Array.isArray(data.sensors) ? data.sensors : [];
		var cpu = sensors.filter(function(s) { return s.cat == 'cpu'; });
		var wifi = sensors.filter(function(s) { return s.cat == 'wifi'; });

		var table = E('table', { 'class': 'table' }, [
			row('CPU 频率', frequency(data)),
			row('CPU 温度', temperature(cpu)),
			row('Wi-Fi 温度', temperature(wifi))
		]);

		var used = this.usage;

		if (used == null)
			table.appendChild(row('CPU 使用率', '正在采集…'));
		else
			table.appendChild(row('CPU 使用率', [
				E('div', { 'class': 'cbi-progressbar', 'title': '%.1f%%'.format(used) }, [
					E('div', { 'style': 'width:%.2f%%'.format(used) })
				]),
				E('span', {}, [ ' %.1f%%'.format(used) ])
			]));

		// 采集脚本无法归类为 CPU 或 Wi-Fi 的传感器仍然值得展示。
		var other = sensors.filter(function(s) {
			return s.cat != 'cpu' && s.cat != 'wifi';
		});

		if (other.length)
			table.appendChild(row('其他传感器',
				other.map(function(s) {
					return '%s %.1f °C'.format(s.name, s.celsius);
				}).join(' / ')));

		return table;
	}
});

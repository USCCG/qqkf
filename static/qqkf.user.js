// ==UserScript==
// @name         QQKF · 航班历史助手
// @namespace    https://github.com/USCCG/qqkf
// @version      2.1.0
// @description  从手动选中的 Flightradar24 或 FlightAware 历史记录保存航班到日志
// @match        https://usccg.github.io/qqkf/*
// @match        https://www.flightradar24.com/data/flights/*
// @match        https://www.flightaware.com/live/flight/*
// @match        https://flightaware.com/live/flight/*
// @run-at       document-start
// @noframes
// @grant        GM_openInTab
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// ==/UserScript==

/* global GM_openInTab, GM_setValue, GM_deleteValue, GM_addValueChangeListener, GM_removeValueChangeListener */

// Authored by LLM, model GPT-6
function calendarDay(text) {
	const match = /\b(\d{1,2})[ -]([a-z]{3})[ -](\d{4})\b/i.exec(text);
	if (!match) return text.match(/\b\d{4}-\d\d-\d\d\b/)?.[0];
	const month =
		'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(match[2].toLowerCase()) +
		1;
	if (month) return [match[3], String(month).padStart(2, '0'), match[1].padStart(2, '0')].join('-');
}

// Authored by LLM, model GPT-6
function clock(text) {
	const parts = /\b(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(text);
	if (!parts) return '';
	let hour = Number(parts[1]);
	if (parts[3]) hour = (hour % 12) + (parts[3].toUpperCase() === 'PM' ? 12 : 0);
	return String(hour).padStart(2, '0') + ':' + parts[2];
}

// Authored by LLM, model GPT-6
function airport(cell) {
	const link = cell.querySelector('a');
	// On narrow layouts FR24 places the code in a separate responsive badge.
	for (const part of cell.querySelectorAll('a span')) {
		if (!part.children.length && /^[A-Z]{3}$/.test(part.textContent)) return part.textContent;
	}
	const label = cell.innerText;
	return (
		/\(([A-Z]{3,4})(?:\s*\/|\))/.exec(label)?.[1] ||
		/\/airports\/([a-z]{3})(?:[/?#]|$)/i.exec(link?.href)?.[1]?.toUpperCase() ||
		/^[A-Z]{3,4}$/.exec(label.trim())?.[0]
	);
}

// Edited by LLM, model GPT-6
function readRow(row, fr24) {
	const cells = [...row.querySelectorAll(':scope > td, :scope > [role="cell"]')];
	const date = rowDate(row);
	if (!date || cells.length < (fr24 ? 9 : 7) || /cancelled|canceled|diverted/i.test(row.innerText))
		return;
	if (fr24 ? !/landed/i.test(cells[8].innerText) : !/\d+:\d\d/.test(cells[6].innerText)) return;
	const plane = cells[fr24 ? 3 : 1];
	const type = /\b[A-Z0-9]{3,4}\b/.exec(plane.innerText)?.[0] || '';
	const registration =
		plane.querySelectorAll('a')[1]?.innerText.trim() ||
		/\(([A-Z0-9-]{3,12})\)/.exec(plane.innerText)?.[1] ||
		'';
	const from = airport(cells[fr24 ? 1 : 2]);
	const to = airport(cells[fr24 ? 2 : 3]);
	if (!from || !to) return;
	const departure = clock(cells[fr24 ? 6 : 4].innerText);
	const arrival = clock(cells[fr24 ? 8 : 5].innerText);
	const timed =
		!fr24 ||
		confirm(`确认 ${from} ${departure} 和 ${to} ${arrival} 都是机场当地时间？取消将跳过时间。`);
	return {
		date,
		from,
		to,
		aircraftType: type,
		registration,
		departureTime: timed ? departure : '',
		arrivalTime: timed ? arrival : ''
	};
}

const messages = {
	saved: '已保存到日志',
	duplicate: '日志已有这趟航班，没有重复添加',
	conflict: '日期、航班号或机场不一致，未保存',
	invalid: '数据不完整，请回 QQKF 核对并保存',
	failed: '保存失败，请检查 QQKF 浏览器存储',
	busy: '正在处理另一趟航班，请稍后重试',
	stale: '原表单已变化，请从 QQKF 重新打开',
	airport: '无法识别机场代码，请回 QQKF 手动填写'
};

const detailURL =
	/^https:\/\/(?:www\.)?flightaware\.com\/live\/flight\/([A-Z0-9]{3,8})\/history\/\d{8}\/\d{4}Z\/([A-Z0-9]{3,4})\/([A-Z0-9]{3,4})\/?$/i;

// Use the displayed departure day. The UTC date in the URL can be different.
// Authored by LLM, model GPT-6
function rowDate(row) {
	const cell = row.querySelector('td, [role="cell"]');
	return calendarDay(cell?.querySelector('time')?.dateTime || cell?.innerText || '');
}

// Add choices as the tracker renders the requested day, including separate legs under one number.
// Authored by LLM, model GPT-6
function markDay(panel, flight, day, fr24, send) {
	const linked = new Set();
	// Authored by LLM, model GPT-6
	function mark() {
		for (const row of document.querySelectorAll('tr, [role="row"]')) {
			if (row.querySelector('[data-qqkf-save]') || rowDate(row) !== day) continue;
			if (/cancelled|canceled|diverted/i.test(row.innerText)) continue;
			if (fr24 && !/landed/i.test(row.innerText)) continue;
			const cell = row.querySelector('td, [role="cell"]');
			const anchor = cell.querySelector('a[href*="/history/"]');
			const match = anchor && detailURL.exec(anchor.origin + anchor.pathname);
			if (match && match[1].toUpperCase() !== flight) continue;
			const save = document.createElement('button');
			save.type = 'button';
			save.dataset.qqkfSave = '';
			save.textContent = '保存到日志';
			save.style.cssText =
				'display:block;border:0;border-radius:6px;padding:5px;background:#1748a8;color:white;cursor:pointer;font:14px sans-serif';
			// Authored by LLM, model GPT-6
			save.onclick = (event) => {
				event.preventDefault();
				event.stopPropagation();
				if (event.isTrusted) send(readRow(row, fr24), true);
			};
			cell.append(save);
			if (match && !linked.has(anchor.pathname)) {
				linked.add(anchor.pathname);
				const link = document.createElement('a');
				link.style.cssText =
					'display:block;padding:10px;color:#1748a8;background:white;font:15px sans-serif';
				link.textContent = `${day} · ${match[2]} → ${match[3]} · 详情`;
				link.href = anchor.origin + anchor.pathname + location.hash;
				panel.prepend(link);
			}
		}
	}
	mark();
	// Authored by LLM, model GPT-6
	const observer = new MutationObserver((changes) => {
		for (const change of changes) {
			if (change.target.closest?.('table, [role="table"]')) return mark();
			for (const node of change.addedNodes) {
				if (node.querySelector?.('tr, [role="row"]')) return mark();
			}
		}
	});
	observer.observe(document.body, { childList: true, subtree: true });
}

// Edited by LLM, model GPT-6
function readDetail() {
	const summary = document.querySelector('.flightPageSummaryBlock');
	const active = document.querySelector('.flightPageDataRowActive[data-type="past"]');
	if (!summary || (!active && !/arrived at/i.test(summary.innerText))) return;
	const [origin, destination] = summary.querySelectorAll('.flightPageSummaryAirportCode');
	const from = origin?.innerText.trim();
	const to = destination?.innerText.trim();
	const date = calendarDay(
		summary.querySelector('.flightPageSummaryDepartureDay')?.innerText || ''
	);
	if (!date || !/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) return;
	const plane = active?.querySelector('.flightPageActivityLogData.optional')?.innerText.trim();
	return {
		date,
		from,
		to,
		aircraftType: /^[A-Z0-9]{3,4}$/.test(plane) ? plane : '',
		departureTime: clock(
			summary.querySelector('.flightPageSummaryTimes .flightPageSummaryOrigin')?.innerText || ''
		),
		arrivalTime: clock(
			summary.querySelector('.flightPageSummaryTimes .flightPageSummaryDestination')?.innerText ||
				''
		)
	};
}

// Edited by LLM, model GPT-6
function pickRow(channel, flight, day) {
	const fr24 = location.hostname.endsWith('flightradar24.com');
	const detail = !fr24 && detailURL.test(location.origin + location.pathname);
	const panel = document.createElement('div');
	panel.style.cssText = 'position:fixed;right:16px;bottom:24px;z-index:2147483647';
	const button = document.createElement('button');
	button.type = 'button';
	button.style.cssText =
		'border:0;border-radius:24px;background:#1748a8;color:white;padding:12px 18px;font:15px sans-serif;cursor:pointer';
	let picking = false;
	button.textContent = detail ? `QQKF · 保存 ${flight} 到日志` : `QQKF · 选择 ${flight} ${day}`;
	panel.append(button);
	document.body.append(panel);
	if (!detail && day) markDay(panel, flight, day, fr24, send);

	// Edited by LLM, model GPT-6
	function send(result, explicit = false) {
		if (button.disabled) return;
		if (!location.pathname.toUpperCase().split('/').includes(flight))
			return alert('航班号已变，请从 QQKF 重新打开。');
		if (!result) return alert('无法识别这条记录，请选择英文版页面中已完成的航班。');
		if (day && result.date !== day) return alert('日期不一致，请选择 ' + day);
		if (
			!detail &&
			!explicit &&
			!confirm(`保存 ${flight} · ${result.date} · ${result.from} → ${result.to} 到日志？`)
		)
			return;
		picking = false;
		button.disabled = true;
		button.textContent = '等待 QQKF 保存…';
		// Authored by LLM, model GPT-6
		const listener = GM_addValueChangeListener(channel, (key, previous, code) => {
			if (typeof code !== 'string') return;
			clearTimeout(timer);
			GM_removeValueChangeListener(listener);
			GM_deleteValue(key);
			button.textContent = messages[code] || '请回 QQKF 检查日志';
			button.disabled = code === 'saved' || code === 'duplicate';
		});
		// Authored by LLM, model GPT-6
		const timer = setTimeout(() => {
			GM_removeValueChangeListener(listener);
			GM_deleteValue(channel);
			button.textContent = '未收到保存确认，请回 QQKF 检查日志和脚本版本';
		}, 20000);
		GM_setValue(channel, result);
	}
	// Authored by LLM, model GPT-6
	button.onclick = (event) => {
		if (!event.isTrusted) return;
		if (detail) return send(readDetail());
		picking = !picking;
		button.textContent = picking ? '请点选一条航班记录 · 取消' : `QQKF · 选择 ${flight} ${day}`;
	};
	if (detail) return;
	// Read just the row picked by the user, even when a table was rendered after page load.
	// Edited by LLM, model GPT-6
	document.addEventListener(
		'click',
		(event) => {
			if (
				!picking ||
				!event.isTrusted ||
				panel.contains(event.target) ||
				event.target.closest('[data-qqkf-save]')
			)
				return;
			const row = event.target.closest('tr, [role="row"]');
			if (!row) return;
			event.preventDefault();
			event.stopImmediatePropagation();
			send(readRow(row, fr24));
		},
		true
	);
}

// Edited by LLM, model GPT-6
function install() {
	const tools = document.querySelector('[data-qqkf-history]');
	if (!tools || tools.childElementCount) return;
	const form = tools.closest('form');
	const number = form.elements.namedItem('flightNumber');
	const date = form.elements.namedItem('date');
	const status = document.createElement('p');
	status.setAttribute('role', 'status');

	// Edited by LLM, model GPT-6
	async function lookup(fr24) {
		const original = number.value;
		const day = date.value;
		const match = /^([A-Z0-9]{2}|[A-Z]{3}) ?0*(\d{1,4}[A-Z]?)$/.exec(original.trim().toUpperCase());
		if (!match) return (status.textContent = '请先输入航班号，例如 BA7。');
		let code = match[1];
		if (code.length !== (fr24 ? 2 : 3)) {
			const response = await fetch('/qqkf/data/airlines.json');
			const choices = new Map();
			for (const [iata, icao, name] of await response.json()) {
				if ((fr24 ? icao : iata) === code && iata && icao) choices.set(fr24 ? iata : icao, name);
			}
			const first = choices.keys().next().value;
			if (!first)
				return (status.textContent = fr24 ? '请使用 IATA 航班号。' : '请使用 ICAO 航班号。');
			if (choices.size > 1) {
				let options = '';
				for (const [id, name] of choices) options += `\n${id}  ${name}`;
				code = prompt('请选择航司代码' + options, first)
					?.trim()
					.toUpperCase();
				if (!choices.has(code)) return;
			} else code = first;
		}
		if (!number.isConnected || number.value !== original || day !== date.value) return;
		const flight = code + match[2];
		const page = fr24
			? 'https://www.flightradar24.com/data/flights/' + flight.toLowerCase()
			: 'https://www.flightaware.com/live/flight/' + flight + '/history';
		const channel = 'qqkf-' + crypto.randomUUID();
		const previousListener = listeners.get(fr24);
		if (previousListener !== undefined) GM_removeValueChangeListener(previousListener);
		// Edited by LLM, model GPT-6
		const listener = GM_addValueChangeListener(channel, async (key, previous, result) => {
			if (!result || typeof result !== 'object') return;
			// Authored by LLM, model GPT-6
			function reply(code) {
				status.textContent = messages[code];
				GM_setValue(key, code);
			}
			if (result.from.length === 4 || result.to.length === 4) {
				try {
					const response = await fetch('/qqkf/data/airports.json');
					for (const airport of await response.json()) {
						if (result.from === airport[8]) result.from = airport[0];
						if (result.to === airport[8]) result.to = airport[0];
					}
				} catch {
					return reply('airport');
				}
				if (result.from.length !== 3 || result.to.length !== 3) return reply('airport');
			}
			if (
				!number.isConnected ||
				number.value !== original ||
				date.value !== day ||
				listeners.get(fr24) !== listener
			)
				return reply('stale');
			result.flightNumber = original;
			// Authored by LLM, model GPT-6
			const detail = JSON.stringify(result, (key, value) => (value === '' ? undefined : value));
			// Authored by LLM, model GPT-6
			form.addEventListener('qqkf-result', (event) => reply(event.detail), { once: true });
			form.dispatchEvent(new CustomEvent('qqkf-save', { detail }));
		});
		listeners.set(fr24, listener);
		GM_openInTab(`${page}#${channel}/${flight}/${day}`, { active: true });
		status.textContent = day
			? '在对应日期那一行点「保存到日志」。如需登机口时间，可选 FlightAware 详情。'
			: '在历史页点 QQKF，再选择一条记录。';
	}
	for (const name of ['FR24', 'FlightAware']) {
		const button = document.createElement('button');
		button.className = 'border small';
		button.type = 'button';
		button.textContent = name;
		// Edited by LLM, model GPT-6
		button.onclick = async (event) => {
			if (!event.isTrusted) return;
			try {
				await lookup(name === 'FR24');
			} catch {
				status.textContent = '无法打开历史页，请检查网络和油猴权限。';
			}
		};
		tools.append(button);
	}
	tools.append(status);
}

const listeners = new Map();
if (location.hostname === 'usccg.github.io') {
	new MutationObserver(install).observe(document, { childList: true, subtree: true });
	install();
} else {
	const request = /^#(qqkf-[a-f0-9-]{36})\/([A-Z0-9]{3,8})\/(\d{4}-\d\d-\d\d|)$/.exec(
		location.hash
	);
	if (request) {
		// Authored by LLM, model GPT-6
		const start = () => pickRow(request[1], request[2], request[3]);
		if (document.readyState !== 'loading') start();
		else document.addEventListener('DOMContentLoaded', start, { once: true });
	}
}

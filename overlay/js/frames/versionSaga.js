//checks to see if it needs to run
if (!loadedVersions.includes('/js/frames/versionSaga.js')) {
	loadedVersions.push('/js/frames/versionSaga.js');
	sizeCanvas('saga');
	document.querySelector('#creator-menu-tabs').innerHTML += '<h3 class="selectable readable-background" onclick="toggleCreatorTabs(event, `saga`)">Saga</h3>';
	var newHTML = document.createElement('div');
	newHTML.id = 'creator-menu-saga';
	newHTML.classList.add('hidden');
	newHTML.innerHTML = `
	<div class='readable-background padding'>
		<h5 class='padding margin-bottom input-description'>Adjust the height (first input) and chapter count (second input) of each Saga ability</h5>
		<h5 class='padding margin-bottom input-description'>First Ability:</h5>
		<div class='padding input-grid margin-bottom'>
			<input id='saga-height-0' type='number' class='input' oninput='sagaEdited();' min='0'>
			<input id='saga-chapters-0' type='number' class='input' oninput='sagaEdited();' min='0' max='3' step='1'>
		</div>
		<h5 class='padding margin-bottom input-description'>Second Ability:</h5>
		<div class='padding input-grid margin-bottom'>
			<input id='saga-height-1' type='number' class='input' oninput='sagaEdited();' min='0'>
			<input id='saga-chapters-1' type='number' class='input' oninput='sagaEdited();' min='0' max='3' step='1'>
		</div>
		<h5 class='padding margin-bottom input-description'>Third Ability:</h5>
		<div class='padding input-grid margin-bottom'>
			<input id='saga-height-2' type='number' class='input' oninput='sagaEdited();' min='0'>
			<input id='saga-chapters-2' type='number' class='input' oninput='sagaEdited();' min='0' max='3' step='1'>
		</div>
		<h5 class='padding margin-bottom input-description'>Fourth Ability:</h5>
		<div class='padding input-grid margin-bottom'>
			<input id='saga-height-3' type='number' class='input' oninput='sagaEdited();' min='0'>
			<input id='saga-chapters-3' type='number' class='input' oninput='sagaEdited();' min='0' max='3' step='1'>
		</div>
	</div>`;
	if (!card.saga) {
		card.saga = {abilities:[1, 1, 1, 0], count:3, x:(card.version === "oldSaga" ? 0.1114 : 0.1), width:(card.version === "oldSaga" ? 0.3727 : 0.3947)};
	}
	document.querySelector('#creator-menu-sections').appendChild(newHTML);
	var sagaChapter = new Image();
	setImageUrl(sagaChapter, '/img/frames/saga/sagaChapter.png');
	var sagaDivider = new Image();
	setImageUrl(sagaDivider, '/img/frames/saga/sagaDivider.png');
	sagaChapter.onload = sagaDivider.onload = sagaEdited;
	fixSagaInputs(sagaEdited);
}

// Studio: tanti riquadri quante le aree "abilityN" della carta (4 in Card Conjurer, di più se aggiunte).
function sagaSlots() {
	return Math.max(4, Object.keys(card.text || {}).filter(key => /^ability\d+$/.test(key)).length);
}
// Studio: i campi di altezza e numero dei capitoli si creano quando servono (più di 4 riquadri).
function sagaEnsureInputs(n) {
	var box = document.querySelector('#creator-menu-saga .readable-background');
	if (!box) return;
	for (var i = 0; i < n; i ++) {
		if (document.querySelector('#saga-height-' + i)) continue;
		var row = document.createElement('div');
		row.className = 'padding input-grid margin-bottom';
		row.innerHTML = `<input id='saga-height-${i}' type='number' class='input' oninput='sagaEdited();' min='0'><input id='saga-chapters-${i}' type='number' class='input' oninput='sagaEdited();' min='0' step='1'>`;
		var area = card.text && card.text['ability' + i];
		row.children[0].value = area ? Math.round(scaleHeight(area.height || 0)) : 0;
		row.children[1].value = (card.saga && card.saga.abilities[i]) || 0;
		box.appendChild(row);
	}
}
// Studio: i numeri di ogni riquadro. card.saga.chapters[i] (es. [1, 3]) permette capitoli non consecutivi
// (Blink: I e III nello stesso riquadro); senza, i numeri proseguono in ordine come in Card Conjurer.
function sagaChapterNumbers(i, count, next) {
	var list = card.saga.chapters && card.saga.chapters[i];
	if (Array.isArray(list) && list.length == count && list.every(n => n > 0)) return list.map(Number);
	return Array.from({length:count}, (_, k) => next + k);
}

function sagaEdited() {
	//gather data
	var slots = sagaSlots();
	sagaEnsureInputs(slots);
	for (var i = 0; i < slots; i ++) {
		card.saga.abilities[i] = document.querySelector('#saga-chapters-' + i).value;
	}
	card.saga.count = 0;
	var lastY = card.text.ability0.y;
	for (var i = 0; i < slots; i ++) {
		if (!card.text['ability' + i]) continue;
	 	card.text['ability' + i].y = lastY;
	 	var height = parseFloat((parseInt(document.querySelector('#saga-height-' + i).value) / card.height).toFixed(4)) || 0;
	 	if (height > 0) {
	 		card.saga.count ++;
	 	}
	 	card.text['ability' + i].height = height;
	 	lastY += height;
	}
	fixSagaInputs();
	//draw to saga canvas
	sagaContext.clearRect(0, 0, sagaCanvas.width, sagaCanvas.height);
	sagaContext.textAlign = 'center';
	var sagaCount = 1;
	for (var i = 0; i < card.saga.count; i ++) {
		var x = scaleX(card.saga.x);
		var y = scaleY(card.text['ability' + i].y);
		var width = scaleWidth(card.saga.width);
		var height = scaleHeight(card.text['ability' + i].height);
		if (sagaDivider.complete) {
			sagaContext.drawImage(sagaDivider, x, y - scaleHeight(0.0029) / 2, width, scaleHeight(0.0029));
		}
		var count = Math.max(1, parseInt(card.saga.abilities[i]) || 1);
		var numbers = sagaChapterNumbers(i, count, sagaCount);
		sagaCount = Math.max(sagaCount, Math.max(...numbers) + 1);
		if (sagaChapter.complete) {
			// Studio: N numeri per riquadro, centrati; se non ci stanno si avvicinano e poi si rimpiccioliscono.
			var spacing = scaleHeight(0.0716);
			var scale = 1;
			if (count > 1) {
				var room = height - scaleHeight(0.012);
				var fit = (room - scaleHeight(0.0629)) / (count - 1);
				if (fit < spacing) spacing = Math.max(fit, scaleHeight(0.0629) * 0.82);
				var total = spacing * (count - 1) + scaleHeight(0.0629);
				if (total > room) {
					scale = Math.max(0.5, room / total);
					spacing *= scale;
				}
			}
			var numeralWidth = scaleWidth(0.0787) * scale;
			var numeralHeight = scaleHeight(0.0629) * scale;
			var numeralX = x - scaleWidth(0.0614) + (scaleWidth(0.0787) - numeralWidth) / 2;
			var numeralTextX = x - scaleWidth(0.0614) + scaleWidth(0.0394);
			sagaContext.font = 'normal normal 550 ' + scaleHeight(0.0324) * scale + 'px plantinsemibold';
			var firstY = y + height / 2 - spacing * (count - 1) / 2 - numeralHeight / 2;
			for (var k = 0; k < count; k ++) {
				var numeralY = firstY + spacing * k;
				sagaContext.drawImage(sagaChapter, numeralX, numeralY, numeralWidth, numeralHeight);
				sagaContext.fillText(romanNumeral(numbers[k]), numeralTextX, numeralY + scaleHeight(0.0429) * scale);
			}
		}
	}
	drawTextBuffer();
	drawCard();
}

function fixSagaInputs(callback) {
	var slots = sagaSlots();
	sagaEnsureInputs(slots);
	for (var i = 0; i < slots; i ++) {
		var area = card.text['ability' + i];
		document.querySelector('#saga-height-' + i).value = area ? scaleHeight(area.height) : 0;
		document.querySelector('#saga-chapters-' + i).value = card.saga.abilities[i] || 0;
	}
	if (callback) {
		callback();
	}
}

function romanNumeral(input) {
	// Studio: qualsiasi numero, non solo fino a VI.
	var n = parseInt(input);
	if (!(n > 0)) return input;
	var out = '';
	[[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].forEach(([v, r]) => { while (n >= v) { out += r; n -= v; } });
	return out;
}

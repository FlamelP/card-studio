//checks to see if it needs to run
if (!loadedVersions.includes('/js/frames/versionPlaneswalker.js')) {
	loadedVersions.push('/js/frames/versionPlaneswalker.js');
	sizeCanvas('planeswalkerPreFrame');
	sizeCanvas('planeswalkerPostFrame');
	document.querySelector('#creator-menu-tabs').innerHTML += '<h3 class="selectable readable-background" onclick="toggleCreatorTabs(event, `planeswalker`)">Planeswalker</h3>';
	var newHTML = document.createElement('div');
	newHTML.id = 'creator-menu-planeswalker';
	newHTML.classList.add('hidden');
	newHTML.innerHTML = `
	<div class='readable-background padding'>
		<h5 class='padding margin-bottom input-description'>Adjust the height (first input), loyalty cost (second input), and loyalty placement (third input) of each Planeswalker ability</h5>
		<h5 class='padding margin-bottom input-description'>First Ability:</h5>
		<div class='padding input-grid margin-bottom'>
			<input id='planeswalker-height-0' type='number' class='input' oninput='planeswalkerEdited();' min='0'>
			<input id='planeswalker-cost-0' type='text' class='input' oninput='planeswalkerEdited();'>
			<input id='planeswalker-shift-0' type='number' class='input' oninput='planeswalkerEdited();'>
		</div>
		<h5 class='padding margin-bottom input-description'>Second Ability:</h5>
		<div class='padding input-grid margin-bottom'>
			<input id='planeswalker-height-1' type='number' class='input' oninput='planeswalkerEdited();' min='0'>
			<input id='planeswalker-cost-1' type='text' class='input' oninput='planeswalkerEdited();'>
			<input id='planeswalker-shift-1' type='number' class='input' oninput='planeswalkerEdited();'>
		</div>
		<h5 class='padding margin-bottom input-description'>Third Ability:</h5>
		<div class='padding input-grid margin-bottom'>
			<input id='planeswalker-height-2' type='number' class='input' oninput='planeswalkerEdited();' min='0'>
			<input id='planeswalker-cost-2' type='text' class='input' oninput='planeswalkerEdited();'>
			<input id='planeswalker-shift-2' type='number' class='input' oninput='planeswalkerEdited();'>
		</div>
		<h5 class='padding margin-bottom input-description'>Fourth Ability:</h5>
		<div class='padding input-grid margin-bottom'>
			<input id='planeswalker-height-3' type='number' class='input' oninput='planeswalkerEdited();' min='0'>
			<input id='planeswalker-cost-3' type='text' class='input' oninput='planeswalkerEdited();'>
			<input id='planeswalker-shift-3' type='number' class='input' oninput='planeswalkerEdited();'>
		</div>
		<h5 class='padding margin-bottom input-description'>Invert textbox colors:</h5>
		<input id='planeswalker-invert' class='input margin-bottom' type='checkbox' onchange='invertPlaneswalkerColors();'>
	</div>`;
	if (!card.planeswalker) {
		if (card.version.includes('Compleated')) {
			card.planeswalker = {abilities:['+1', '0', '-7', ''], abilityAdjust:[0, 0, 0, 0], count:3, x:0.1167, width:0.8094};
		} else {
			card.planeswalker = {abilities:['', '+1', '0', '-7'], abilityAdjust:[0, 0, 0, 0], count:3, x:0.1167, width:0.8094};
		}
	}
	if (card.version == 'planeswalkerSeventh') {
		card.planeswalker.abilityAdjust = [-0.0143, -0.0143, -0.0143, -0.0143];
	}
	window.planeswalkerAbilityLayout = [[[0.7467], [0.6953, 0.822], [0.6639, 0.7467, 0.8362], [0.6505, 0.72, 0.7905, 0.861]],[[0.72], [0.6391, 0.801], [0.5986, 0.72, 0.8415], [0.5986, 0.6796, 0.7605, 0.8415]]];
	// Studio: da 5 abilità in su le icone si distribuiscono fra la prima e l'ultima posizione del caso a 4.
	window.planeswalkerAbilityLayout.forEach(rows => {
		const [first, , , last] = rows[3];
		for (let n = 5; n <= 10; n ++) rows[n - 1] = Array.from({length:n}, (_, i) => first + (last - first) * i / (n - 1));
	});
	document.querySelector('#creator-menu-sections').appendChild(newHTML);
	// Studio: i campi di altezza, costo e spostamento si creano quando servono (più di 4 abilità).
	window.planeswalkerEnsureInputs = function(n) {
		const box = document.querySelector('#creator-menu-planeswalker .readable-background');
		for (let i = 0; i < n; i ++) {
			if (document.querySelector('#planeswalker-height-' + i)) continue;
			const row = document.createElement('div');
			row.className = 'padding input-grid margin-bottom';
			row.innerHTML = `<input id='planeswalker-height-${i}' type='number' class='input' oninput='planeswalkerEdited();' min='0'><input id='planeswalker-cost-${i}' type='text' class='input' oninput='planeswalkerEdited();'><input id='planeswalker-shift-${i}' type='number' class='input' oninput='planeswalkerEdited();'>`;
			// I campi nascono con i valori della carta: letti vuoti, cancellerebbero costo e posizione dell'abilità.
			const area = card.text && card.text['ability' + i];
			row.children[0].value = area ? Math.round(scaleHeight(area.height || 0)) : 0;
			row.children[1].value = (card.planeswalker && card.planeswalker.abilities[i]) || '';
			row.children[2].value = Math.round(scaleHeight((card.planeswalker && card.planeswalker.abilityAdjust[i]) || 0));
			box.insertBefore(row, box.querySelector('#planeswalker-invert')?.previousElementSibling || null);
		}
	};
	var plusIcon = new Image();
	setImageUrl(plusIcon, '/img/frames/planeswalker/planeswalkerPlus.png');
	var minusIcon = new Image();
	setImageUrl(minusIcon, '/img/frames/planeswalker/planeswalkerMinus.png');
	var neutralIcon = new Image();
	setImageUrl(neutralIcon, '/img/frames/planeswalker/planeswalkerNeutral.png');
	var lightToDark = new Image();
	setImageUrl(lightToDark, '/img/frames/planeswalker/abilityLineOdd.png');
	var darkToLight = new Image();
	setImageUrl(darkToLight, '/img/frames/planeswalker/abilityLineEven.png');
	var planeswalkerTextMask = new Image();
	planeswalkerTextMask.onload = function(){resetPlaneswalkerImages(fixPlaneswalkerInputs(planeswalkerEdited));}
	setImageUrl(planeswalkerTextMask, '/img/frames/planeswalker/text.svg');
	var lightColor = 'white';
	var darkColor = '#a4a4a4';
} else {
	resetPlaneswalkerImages(fixPlaneswalkerInputs(planeswalkerEdited));
}

function planeswalkerEdited() {
	// manage text masks
	var planeswalkerTall = 0;
	if (card.version.includes('Tall') || card.version.includes('Compleated')) {
		planeswalkerTall = 1;
		if (!(planeswalkerTextMask.src.includes('tall'))) {
			setImageUrl(planeswalkerTextMask, '/img/frames/planeswalker/tall/planeswalkerTallMaskRules.png');
		}
	} else if (card.version == 'planeswalkerTransformFront') {
		if (!planeswalkerTextMask.src.includes('transform/textFront')) {
			setImageUrl(planeswalkerTextMask, '/img/frames/planeswalker/transform/textFront.svg');
		}
	} else {
		if (!planeswalkerTextMask.src.includes('planeswalker/text.svg')) {
			setImageUrl(planeswalkerTextMask, '/img/frames/planeswalker/text.svg');
		}
	}
	// manage textbox size
	if (card.version.toLowerCase().includes('TransformFront')) {
		card.planeswalker.x = 0.1167;
		card.planeswalker.width = 0.8334;
	} else {
		card.planeswalker.x = 0.1167;
		card.planeswalker.width = 0.8094;
	}
	// Studio: tanti riquadri quante le aree "abilityN" della carta (4 in Card Conjurer, di più se aggiunte).
	var slots = planeswalkerSlots();
	window.planeswalkerEnsureInputs?.(slots);
	for (var i = 0; i < slots; i ++) {
		card.planeswalker.abilities[i] = document.querySelector('#planeswalker-cost-' + i).value;
		card.planeswalker.abilityAdjust[i] = document.querySelector('#planeswalker-shift-' + i).value / card.height;
	}
	card.planeswalker.count = 0;
	var lastY = card.text.ability0.y;
	// Studio: con 5 o più abilità i simboli sono compatti (come sulle carte stampate) e il testo parte subito dopo.
	var active = 0;
	for (var i = 0; i < slots; i ++) if (parseInt(document.querySelector('#planeswalker-height-' + i).value) > 0) active ++;
	var compact = active >= 5;
	for (var i = 0; i < slots; i ++) {
	 	card.text['ability' + i].y = lastY;
	 	var height = parseFloat((parseInt(document.querySelector('#planeswalker-height-' + i).value) / card.height).toFixed(4));
	 	if (height > 0) {
	 		card.planeswalker.count ++;
	 	}
	 	if (!card.planeswalker.orig_ability_textbox_x) {
	 		card.planeswalker.orig_ability_textbox_x = card.text['ability' + i].x;
	 		card.planeswalker.orig_ability_textbox_width = card.text['ability' + i].width;
	 	}
	 	if (document.querySelector('#planeswalker-cost-' + i).value == "") {
	 		card.text['ability' + i].x = card.planeswalker.orig_ability_textbox_x - 0.044;
	 		card.text['ability' + i].width = card.planeswalker.orig_ability_textbox_width + 0.044;
	 	} else if (compact) {
	 		var right = card.planeswalker.orig_ability_textbox_x + card.planeswalker.orig_ability_textbox_width;
	 		card.text['ability' + i].x = PLANESWALKER_COMPACT_TEXT_X;
	 		card.text['ability' + i].width = right - PLANESWALKER_COMPACT_TEXT_X;
	 	} else if (card.planeswalker.orig_ability_textbox_x) {
	 		card.text['ability' + i].x = card.planeswalker.orig_ability_textbox_x;
	 		card.text['ability' + i].width = card.planeswalker.orig_ability_textbox_width;
	 	}
	 	card.text['ability' + i].height = height;
	 	lastY += height;
	}
	fixPlaneswalkerInputs();
	var transitionHeight = scaleHeight(0.0048);
	planeswalkerPreFrameContext.clearRect(0, 0, planeswalkerPreFrameCanvas.width, planeswalkerPreFrameCanvas.height);
	planeswalkerPreFrameContext.globalCompositeOperation = 'source-over';
	planeswalkerPostFrameContext.clearRect(0, 0, planeswalkerPostFrameCanvas.width, planeswalkerPostFrameCanvas.height);
	if (!['planeswalkerSDCC15', 'planeswalkerSeventh'].includes(card.version)) {
		const above = card.text.studioPwAbove;
		const below = card.text.studioPwBelow;
		const left = scaleX(card.planeswalker.x);
		const width = scaleWidth(card.planeswalker.width);
		planeswalkerPreFrameContext.fillStyle = lightColor;
		planeswalkerPreFrameContext.globalAlpha = 0.608;
		// Studio: il testo sopra è la prima fascia (chiara); le abilità alternano da lì in poi, come sulle carte stampate.
		const shift = above?.height > 0 ? 1 : 0;
		if (below?.height > 0) {
			if (card.planeswalker.count && (shift + card.planeswalker.count) % 2) {
				planeswalkerPreFrameContext.fillStyle = darkColor;
				planeswalkerPreFrameContext.globalAlpha = 0.706;
			}
			const y = card.planeswalker.count ? scaleY(below.y) : scaleY(below.y) - scaleHeight(0.1);
			planeswalkerPreFrameContext.fillRect(left, y, width, scaleHeight(below.height + 0.5));
			planeswalkerPreFrameContext.fillStyle = lightColor;
			planeswalkerPreFrameContext.globalAlpha = 0.608;
		}
		if (above?.height > 0) {
			const y = scaleY(above.y) - scaleHeight(0.1);
			const bottom = scaleY(above.y + above.height);
			const join = card.planeswalker.count ? transitionHeight : 0;
			// Senza abilità né testo sotto, la fascia chiara arriva fino in fondo.
			const end = join || below?.height > 0 ? bottom - join : bottom + scaleHeight(0.5);
			planeswalkerPreFrameContext.fillRect(left, y, width, end - y);
			if (join && lightToDark.complete) {
				planeswalkerPreFrameContext.globalAlpha = 1;
				planeswalkerPreFrameContext.drawImage(lightToDark, left, bottom - join, width, 2 * join);
			}
		}
		planeswalkerPreFrameContext.globalAlpha = 1;
		for (var i = 0; i < card.planeswalker.count; i ++) {
			var x = left;
			var y = scaleY(card.text['ability' + i].y);
			var height = scaleHeight(card.text['ability' + i].height);
			if (i == 0 && !above?.height) {
				y -= scaleHeight(0.1);
				height += scaleHeight(0.1);
			}
			if (i == card.planeswalker.count - 1 && !below?.height && (i > 0 || above?.height)) height += scaleHeight(0.5);
			if ((i + shift) % 2 == 0) {
				planeswalkerPreFrameContext.fillStyle = lightColor;
				planeswalkerPreFrameContext.globalAlpha = 0.608;
				planeswalkerPreFrameContext.fillRect(x, y + transitionHeight, width, height - 2 * transitionHeight);
				planeswalkerPreFrameContext.globalAlpha = 1;
				if (lightToDark.complete) {
					planeswalkerPreFrameContext.drawImage(lightToDark, x, y + height - transitionHeight, width, 2 * transitionHeight);
				}
			} else {
				planeswalkerPreFrameContext.fillStyle = darkColor;
				planeswalkerPreFrameContext.globalAlpha = 0.706;
				planeswalkerPreFrameContext.fillRect(x, y + transitionHeight, width, height - 2 * transitionHeight);
				planeswalkerPreFrameContext.globalAlpha = 1;
				if (darkToLight.complete) {
					planeswalkerPreFrameContext.drawImage(darkToLight, x, y + height - transitionHeight, width, 2 * transitionHeight);
				}
			}
		}
	}
	planeswalkerPreFrameContext.globalCompositeOperation = 'destination-in';
	if (planeswalkerTextMask.complete) {
		planeswalkerPreFrameContext.drawImage(planeswalkerTextMask, scaleX(0), scaleY(0), scaleWidth(1), scaleHeight(1));
	}
	planeswalkerPostFrameContext.globalCompositeOperation = 'source-over';
	planeswalkerPostFrameContext.fillStyle = 'white'
	planeswalkerPostFrameContext.font = scaleHeight(0.0286) + 'px belerenbsc';
	planeswalkerPostFrameContext.textAlign = 'center';
	// Studio: tutti i simboli hanno la stessa misura, quella del più piccolo (il riquadro più basso decide quanto rimpicciolire).
	var uniform = 1;
	for (var i = 0; i < card.planeswalker.count; i ++) {
		var slot = card.text['ability' + i];
		if (slot && card.planeswalker.abilities[i]) uniform = Math.min(uniform, Math.max(0.7, Math.min(1, slot.height / 0.06)));
	}
	if (card.planeswalker.count >= 5) uniform = PLANESWALKER_COMPACT_ICON;
	for (var i = 0; i < card.planeswalker.count; i ++) {
		var planeswalkerIconValue = card.planeswalker.abilities[i];
		var planeswalkerPlacement = scaleY(planeswalkerAbilityLayout[planeswalkerTall][card.planeswalker.count - 1][i] + card.planeswalker.abilityAdjust[i])
		// Studio: con molte abilità i riquadri sono bassi; il simbolo si rimpicciolisce (fino al 70%) per stare nel suo
		// riquadro e non accavallarsi con quello vicino. Centro orizzontale e posizione verticale restano gli stessi.
		var k = uniform;
		var iconX = (left, width) => scaleX(left);
		var labelX = left => scaleX(left + (0.1027 - left) * k);
		// Il simbolo resta dentro il suo riquadro: centrato sulla prima riga, quello di un'abilità lunga sporgeva in quella sopra.
		var area = card.text['ability' + i];
		if (area) {
			var top = scaleY(area.y), bottom = scaleY(area.y + area.height);
			var reach = planeswalkerIconValue.includes('+') ? [0.0258, 0.0724] : planeswalkerIconValue.includes('-') ? [0.0153, 0.0705] : [0.0153, 0.061];
			var above = scaleHeight(reach[0] * k), size = scaleHeight(reach[1] * k), margin = scaleHeight(0.006);
			if (bottom - top > size) planeswalkerPlacement = Math.min(Math.max(planeswalkerPlacement, top + above - margin), bottom - size + above + margin);
		}
		planeswalkerPostFrameContext.font = scaleHeight(0.0286 * k) + 'px belerenbsc';
		if (planeswalkerIconValue.includes('+')) {
			if (plusIcon.complete) {
				planeswalkerPostFrameContext.drawImage(plusIcon, iconX(0.0294, 0.14), planeswalkerPlacement - scaleHeight(0.0258 * k), scaleWidth(0.14 * k), scaleHeight(0.0724 * k));
			}
			planeswalkerPostFrameContext.fillText(planeswalkerIconValue, labelX(0.0294), planeswalkerPlacement + scaleHeight(0.0172 * k));
		} else if (planeswalkerIconValue.includes('-')) {
			if (minusIcon.complete) {
				planeswalkerPostFrameContext.drawImage(minusIcon, iconX(0.028, 0.1414), planeswalkerPlacement - scaleHeight(0.0153 * k), scaleWidth(0.1414 * k), scaleHeight(0.0705 * k));
			}
			planeswalkerPostFrameContext.fillText(planeswalkerIconValue, labelX(0.028), planeswalkerPlacement + scaleHeight(0.0181 * k));
		} else if (planeswalkerIconValue != '') {
			if (neutralIcon.complete) {
				planeswalkerPostFrameContext.drawImage(neutralIcon, iconX(0.028, 0.1414), planeswalkerPlacement - scaleHeight(0.0153 * k), scaleWidth(0.1414 * k), scaleHeight(0.061 * k));
			}
			planeswalkerPostFrameContext.fillText(planeswalkerIconValue, labelX(0.028), planeswalkerPlacement + scaleHeight(0.0191 * k));
		}
	}
	drawTextBuffer();
	drawCard();
}

// Studio: simboli compatti (60%) allineati al bordo sinistro; il testo comincia subito dopo i due punti del simbolo.
var PLANESWALKER_COMPACT_ICON = 0.65;
var PLANESWALKER_COMPACT_TEXT_X = 0.14;
function planeswalkerSlots() {
	return Math.max(4, Object.keys(card.text || {}).filter(key => /^ability\d+$/.test(key)).length);
}
function fixPlaneswalkerInputs(callback) {
	var slots = planeswalkerSlots();
	window.planeswalkerEnsureInputs?.(slots);
	for (var i = 0; i < slots; i ++) {
		var area = card.text['ability' + i];
		document.querySelector('#planeswalker-height-' + i).value = area ? scaleHeight(area.height) : 0;
		document.querySelector('#planeswalker-cost-' + i).value = card.planeswalker.abilities[i] || '';
		document.querySelector('#planeswalker-shift-' + i).value = scaleHeight(card.planeswalker.abilityAdjust[i] || 0);
	}
	if (callback) {
		callback();
	}
}

function resetPlaneswalkerImages(callback) {
	var planeswalkerImageFolder = '';
	var planeswalkerImageExtension = 'png';
	if (card.version == 'planeswalkerSDCC15') {
		planeswalkerImageFolder = '/sdcc15';
		planeswalkerImageExtension = 'svg';
	}
	setImageUrl(plusIcon, `/img/frames/planeswalker${planeswalkerImageFolder}/planeswalkerPlus.${planeswalkerImageExtension}`);
	setImageUrl(minusIcon, `/img/frames/planeswalker${planeswalkerImageFolder}/planeswalkerMinus.${planeswalkerImageExtension}`);
	setImageUrl(neutralIcon, `/img/frames/planeswalker${planeswalkerImageFolder}/planeswalkerNeutral.${planeswalkerImageExtension}`);
	setImageUrl(lightToDark, `/img/frames/planeswalker${planeswalkerImageFolder}/abilityLineOdd.${planeswalkerImageExtension}`);
	setImageUrl(darkToLight, `/img/frames/planeswalker${planeswalkerImageFolder}/abilityLineEven.${planeswalkerImageExtension}`);
	if (!darkToLight.onload) {
		darkToLight.onload = function() {planeswalkerEdited();}
	}
	if (callback) {
		callback();
	}
}

function invertPlaneswalkerColors(reverse = false) {
	if (reverse) {
		document.querySelector('#planeswalker-invert').checked = card.planeswalker.invert;
	} else {
		card.planeswalker.invert = document.querySelector('#planeswalker-invert').checked;
	}
	if (!lightToDark.onload) {
		lightToDark.onload = planeswalkerEdited;
		darkToLight.onload = planeswalkerEdited;
	}
	if (card.planeswalker.invert) {
		darkColor = '#5b5b5b';
		lightColor = 'black';
		setImageUrl(lightToDark, '/img/frames/planeswalker/abilityLineOddDarkened.png');
		setImageUrl(darkToLight, '/img/frames/planeswalker/abilityLineEvenDarkened.png');
	} else {
		darkColor = '#a4a4a4';
		lightColor = 'white';
		setImageUrl(lightToDark, '/img/frames/planeswalker/abilityLineOdd.png');
		setImageUrl(darkToLight, '/img/frames/planeswalker/abilityLineEven.png');
	}
}
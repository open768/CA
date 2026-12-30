'use strict'
/**************************************************************************
Copyright (C) Chicken Katsu 2013-2022
This code is protected by the terms of the
Creative Commons Attribution 4.0 International License
https://creativecommons.org/licenses/by/4.0/legalcode
For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk
// USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED
**************************************************************************/

class cCAWidgetTypes {
	static IDs = {
		RULE: 'RU',
		STATUS: 'ST',
		CELL_CONTAINER: 'CC',
		RULE_NEIGHBOUR_COUNT: 'RNC',
		RULE_VERB: 'RVE',
		RULE_OUT_STATE: 'ROS',
		RULE_IN_STATE: 'RIS'
	}
}

class cCARuleCell extends HTMLElement {
	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		this.index = Number(this.getAttribute('index'))
		this.value = Number(this.getAttribute('value')) || 0
		this.cell_size = Number(this.getAttribute('cell-size')) || 10
		this.classList.add(
			'border',
			'rounded',
			'caindex'
		)
		this.addEventListener(
			'click',
			() => this._toggle()
		)
		this._draw()
	}

	_draw () {
		const canvas = document.createElement('canvas')
		const size = this.cell_size * 3 + 2
		canvas.width = size
		canvas.height = size
		const context = canvas.getContext('2d')
		context.strokeStyle = 'black'
		context.lineWidth = 1
		for (let line = 1; line <= 2; line++) {
			const position = this.cell_size * line + line + 0.5
			context.beginPath()
			context.moveTo(
				position,
				0
			)
			context.lineTo(
				position,
				size
			)
			context.moveTo(
				0,
				position
			)
			context.lineTo(
				size,
				position
			)
			context.stroke()
		}

		context.fillStyle = 'black'
		let x = this.cell_size / 2
		let y = this.cell_size / 2
		let count = 1
		for (let direction = CA_DIRECTIONS.northwest; direction <= CA_DIRECTIONS.southeast; direction++) {
			if (cCAIndexOps.get_value(
				this.index,
				direction
			) > 0) {
				const cell_width = this.cell_size * 0.8
				context.fillRect(
					x - cell_width / 2,
					y - cell_width / 2,
					cell_width,
					cell_width
				)
			}

			x += this.cell_size + 1
			count++
			if (count > 3) {
				count = 1
				x = this.cell_size / 2
				y += this.cell_size + 1
			}
		}

		this.replaceChildren(canvas)
		this.classList.toggle(
			'caindexon',
			this.value !== 0
		)
	}

	_toggle () {
		this.value = this.value === 0 ? 1 : 0
		this.classList.toggle(
			'caindexon',
			this.value !== 0
		)
		this.dispatchEvent(new CustomEvent(
			'ca-rule-cell-change',
			{
				bubbles: true,
				detail: {
					index: this.index,
					value: this.value
				}
			}
		))
	}
}

customElements.define(
	'ca-rule-cell',
	cCARuleCell
)

class cCAEditorWidget extends HTMLElement {
	rule = null

	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		this.cell_size = Number(this.getAttribute('cell-size')) || 10
		this._render()
		this.addEventListener(
			'ca-rule-cell-change',
			event => this.onEditWidgetClick(event.detail)
		)
		cBrowser.get_clipboard_permissions()
		this._set_status('waiting for clipboard')
		try {
			cBrowser.paste_from_clipboard(text => this.onGotClipText(text))
		} catch (error) {
			cBrowser.writeConsoleWarning(error.message)
			this._set_identity_rule()
		}
	}

	_render () {
		const status_id = `${this.id}${cCAWidgetTypes.IDs.STATUS}`
		const rule_id = `${this.id}${cCAWidgetTypes.IDs.RULE}`
		const cells_id = `${this.id}${cCAWidgetTypes.IDs.CELL_CONTAINER}`
		const card = document.createElement('div')
		card.className = 'card mb-3'
		const status = document.createElement('div')
		status.id = status_id
		status.className = 'card-header'
		status.textContent = '??'
		card.append(status)

		const rule_body = document.createElement('div')
		rule_body.className = 'card-body'
		const rule_input = document.createElement('textarea')
		rule_input.id = rule_id
		rule_input.rows = 1
		rule_input.cols = 100
		rule_input.wrap = 'off'
		rule_input.className = 'form-control font-monospace mb-1'
		rule_input.style.cssText = 'resize: none; white-space: pre; overflow-x: auto; overflow-y: hidden;'
		rule_input.title = 'paste a CARB rule here'
		rule_input.placeholder = 'Paste a CARB rule here (starts with Carb-1-)'
		rule_input.addEventListener(
			'keyup',
			() => this.onRuleInputKeyUp()
		)
		rule_body.append(rule_input)
		const apply_rule = document.createElement('button')
		apply_rule.type = 'button'
		apply_rule.className = 'btn btn-primary'
		apply_rule.title = 'use the rule entered in the box above'
		apply_rule.textContent = 'Apply rule'
		apply_rule.addEventListener(
			'click',
			() => this.onSetRuleClick()
		)
		rule_body.append(apply_rule)
		card.append(rule_body)

		const widgets_card = document.createElement('div')
		widgets_card.className = 'card mb-3'
		const widgets_header = document.createElement('div')
		widgets_header.className = 'card-header'
		widgets_header.textContent = 'Rule Widgets'
		widgets_card.append(widgets_header)
		const explanation = document.createElement('div')
		explanation.className = 'card-body'
		explanation.textContent = 'input configurations below show the output for a particular configuration of a cell and its neighbours. Those highlighted in blue will output 1 (alive) otherwise 0 (dead). Click to change'
		widgets_card.append(explanation)
		const cell_container = document.createElement('div')
		cell_container.id = cells_id
		cell_container.className = 'card-body'
		widgets_card.append(cell_container)

		const controls_card = document.createElement('div')
		controls_card.className = 'card mb-3'
		const controls_header = document.createElement('div')
		controls_header.className = 'card-header'
		controls_header.textContent = 'Rule Controls'
		controls_card.append(controls_header)
		const controls_body = document.createElement('div')
		controls_body.className = 'card-body'
		controls_body.append('Set widgets with state: ')
		const input_state = this._make_select(
			cCAWidgetTypes.IDs.RULE_IN_STATE,
			'Input state',
			cCAModifierTypes.states
		)
		controls_body.append(
			input_state,
			' and '
		)
		const verb = this._make_select(
			cCAWidgetTypes.IDs.RULE_VERB,
			'Neighbour condition',
			cCAModifierTypes.verbs
		)
		controls_body.append(verb)

		const count = document.createElement('select')
		count.id = `${this.id}${cCAWidgetTypes.IDs.RULE_NEIGHBOUR_COUNT}`
		count.className = 'form-select d-inline-block w-auto my-1'
		count.setAttribute(
			'aria-label',
			'Neighbour count'
		)
		for (let i = 1; i <= 8; i++) {
			const option = document.createElement('option')
			option.value = i
			option.textContent = i
			count.append(option)
		}

		controls_body.append(
			count,
			' Neighbours to output '
		)
		const output = document.createElement('select')
		output.id = `${this.id}${cCAWidgetTypes.IDs.RULE_OUT_STATE}`
		output.className = 'form-select d-inline-block w-auto my-1'
		output.setAttribute(
			'aria-label',
			'Output state'
		)
		for (const value of [0, 1]) {
			const option = document.createElement('option')
			option.value = value
			option.textContent = value
			output.append(option)
		}

		controls_body.append(output)
		const apply_neighbours = document.createElement('button')
		apply_neighbours.type = 'button'
		apply_neighbours.className = 'btn btn-primary'
		apply_neighbours.textContent = 'Apply'
		apply_neighbours.addEventListener(
			'click',
			() => this.onNeighbourRuleClick()
		)
		controls_body.append(apply_neighbours)
		controls_card.append(controls_body)
		this.replaceChildren(
			card,
			widgets_card,
			controls_card
		)
	}

	_make_select (suffix, label, values) {
		const select = document.createElement('select')
		select.id = `${this.id}${suffix}`
		select.className = 'form-select d-inline-block w-auto my-1'
		select.setAttribute(
			'aria-label',
			label
		)
		for (const key in values) {
			const item = values[key]
			const option = document.createElement('option')
			option.value = item.id
			option.textContent = item.label
			select.append(option)
		}

		return select
	}

	_set_status (text) {
		this.querySelector(`#${this.id}${cCAWidgetTypes.IDs.STATUS}`).textContent = text
	}

	_add_edit_widgets () {
		const container = this.querySelector(`#${this.id}${cCAWidgetTypes.IDs.CELL_CONTAINER}`)
		container.replaceChildren()
		for (let index = 1; index <= CACONSTS.MAX_INPUTS; index++) {
			let value
			try {
				value = this.rule.get_rule_output(
					CA_STATES.default_state,
					index
				)
			} catch (error) {
				value = 0
				console.log(error.message)
			}

			const cell = document.createElement('ca-rule-cell')
			cell.setAttribute(
				'index',
				index
			)
			cell.setAttribute(
				'value',
				value
			)
			cell.setAttribute(
				'cell-size',
				this.cell_size
			)
			container.append(cell)
		}
	}

	_set_base64Rule (text) {
		this.querySelector(`#${this.id}${cCAWidgetTypes.IDs.RULE}`).value = text
	}

	onGotClipText (text) {
		if (text === '') {
			cBrowser.writeConsoleWarning('nothing in clipboard!')
			this._set_identity_rule()
			return
		}

		try {
			this.rule = cCARuleBase64ImporterV1.makeRule(text)
			this._set_base64Rule(text)
			this.onSetRuleClick()
			this._set_status('rule loaded from clipboard')
		} catch {
			cBrowser.writeConsoleWarning('not a valid rule in clipboard!')
			this._set_identity_rule()
		}
	}

	_set_identity_rule () {
		const rule = cCaIdentityRule.makeRule()
		const text = cCARuleBase64ExporterV1.export(
			rule,
			CA_STATES.default_state
		)
		this._set_base64Rule(text)
		this._set_status('Identity Rule')
		this.onSetRuleClick()
	}

	onSetRuleClick () {
		const text = this.querySelector(`#${this.id}${cCAWidgetTypes.IDs.RULE}`).value
		try {
			this.rule = cCARuleBase64ImporterV1.makeRule(text)
			this._add_edit_widgets()
		} catch (error) {
			console.error(error.stack || error)
			alert(`Whoops - something went wrong setting the rule!\n\n${error.message}`)
		}
	}

	onEditWidgetClick (data) {
		try {
			this.rule.set_output(
				CA_STATES.default_state,
				data.index,
				data.value
			)
			const text = cCARuleBase64ExporterV1.export(
				this.rule,
				CA_STATES.default_state
			)
			this._set_base64Rule(text)
		} catch (error) {
			alert(`Whoops - something went wrong clicking!\n\n${error.message}`)
		}
	}

	onRuleInputKeyUp () {
		const text = this.querySelector(`#${this.id}${cCAWidgetTypes.IDs.RULE}`).value
		const difference = CACONSTS.CARB_V1_BASE64_LENGTH - text.length
		this._set_status(`${difference} chars remaining`)
	}

	onNeighbourRuleClick () {
		const rule = this.rule
		const input_state = parseInt(this.querySelector(`#${this.id}${cCAWidgetTypes.IDs.RULE_IN_STATE}`).value)
		const count = parseInt(this.querySelector(`#${this.id}${cCAWidgetTypes.IDs.RULE_NEIGHBOUR_COUNT}`).value)
		const verb = parseInt(this.querySelector(`#${this.id}${cCAWidgetTypes.IDs.RULE_VERB}`).value)
		const output = parseInt(this.querySelector(`#${this.id}${cCAWidgetTypes.IDs.RULE_OUT_STATE}`).value)
		cCARuleModifier.modify_neighbours(
			rule,
			input_state,
			verb,
			count,
			output
		)
		const text = cCARuleBase64ExporterV1.export(
			rule,
			CA_STATES.default_state
		)
		this._set_base64Rule(text)
		this.onSetRuleClick()
	}
}

customElements.define(
	'ca-editor',
	cCAEditorWidget
)

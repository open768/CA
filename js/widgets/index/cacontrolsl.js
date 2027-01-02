'use strict'
/**************************************************************************
Copyright (C) Chicken Katsu 2013-2026
This code is protected by the terms of the
Creative Commons Attribution 4.0 International License
https://creativecommons.org/licenses/by/4.0/legalcode
For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk
// USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED
**************************************************************************/

const LEFT_CTRL_IDS = {
	rule_text_ID: 'txi',
	rule_type_id: 'tyi',
	status_ID: 'si',
	repeater_ID: 'rei',
	preset_ID: 'pi',
	boredom_ID: 'bi',
	random_ID: 'rni',
	rendering_mode_ID: 'rmi'
}

const CA_CONTROL_TAGS = {
	rule_presets: 'ca-rule-presets',
	word_repeater: 'ca-word-repeater',
	rule_entry: 'ca-rule-entry',
	boredom_control: 'ca-boredom-control',
	rendering_mode: 'ca-rendering-mode',
	controls_left: 'ca-controls-left'
}

const CA_CONTROL_ATTRIBUTES = {
	id_prefix: 'id-prefix',
	base_name: 'base-name'
}

class cCAControlSection extends HTMLElement {
	base_name = null

	static register (tag_name, control_class) {
		customElements.define(
			tag_name,
			control_class
		)
	}

	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		this.base_name = this.getAttribute(CA_CONTROL_ATTRIBUTES.base_name)
		this.classList.add('d-block')
		this._init()
	}

	_child_id (suffix) {
		return `${this.getAttribute(CA_CONTROL_ATTRIBUTES.id_prefix)}${suffix}`
	}
}

class cCARulePresetsControl extends cCAControlSection {
	static {
		cCAControlSection.register(
			CA_CONTROL_TAGS.rule_presets,
			this
		)
	}

	_init () {
		const section = $(
			'<div>',
			{
				class: 'mb-2'
			}
		)[0]
		const id = this._child_id(LEFT_CTRL_IDS.preset_ID)
		const label = $(
			'<label>',
			{
				for: id,
				class: 'form-label'
			}
		)[0]
		label.textContent = 'Rule presets'
		section.append(label)
		const select = $(
			'<select>',
			{
				id,
				class: 'form-select',
				title: 'pick a preset rule'
			}
		)[0]
		const placeholder = new Option(
			'Select',
			-1,
			true,
			true
		)
		placeholder.disabled = true
		select.append(placeholder)
		for (const preset of cCALexicon.get_presets())
			select.append(new Option(
				preset.label,
				JSON.stringify(preset)
			))
		select.append(new Option(
			'Random',
			LEFT_CTRL_IDS.random_ID
		))
		select.addEventListener(
			'change',
			() => this._onPresetSelected(select.value)
		)
		section.append(select)
		this.replaceChildren(section)
	}

	_onPresetSelected (preset) {
		if (!preset)
			return

		let rule
		if (preset === LEFT_CTRL_IDS.random_ID)
			rule = cCaRandomRule.makeRule()
		else {
			const rule_json = JSON.parse(preset)
			switch (rule_json.type) {
				case CARULE_TYPES.life:
					rule = cCARuleLifeImporter.makeRule(rule_json.rule)
					break

				default:
					alert(`unknown rule type: ${rule_json.type}`)
					throw new eCAException('not implemented')
			}
		}

		cCARuleEvent.fire_event(
			this.base_name,
			cCARuleEvent.actions.update_rule,
			rule
		)
	}
}

class cCARepeaterControl extends cCAControlSection {
	static {
		cCAControlSection.register(
			CA_CONTROL_TAGS.word_repeater,
			this
		)
	}

	_init () {
		const section = $(
			'<div>',
			{
				class: 'border-top pt-2 mb-2'
			}
		)[0]
		const id = this._child_id(LEFT_CTRL_IDS.repeater_ID)
		const label = $(
			'<label>',
			{
				for: id,
				class: 'form-label'
			}
		)[0]
		label.textContent = 'Word repeater'
		section.append(label)
		const controls = $(
			'<div>',
			{
				class: 'input-group'
			}
		)[0]
		const input = $(
			'<input>',
			{
				type: 'text',
				id,
				class: 'form-control',
				title: 'put anything in this box - eg your name'
			}
		)[0]
		controls.append(input)
		const button = $(
			'<button>',
			{
				type: 'button',
				class: 'btn btn-outline-primary',
				title: 'creates a rule from the word in the box'
			}
		)[0]
		button.textContent = 'Generate'
		button.addEventListener(
			'click',
			() => this._onGenerate()
		)
		controls.append(button)
		section.append(controls)
		this.replaceChildren(section)
	}

	_onGenerate () {
		const input = this.querySelector(`#${this._child_id(LEFT_CTRL_IDS.repeater_ID)}`)
		const value = input.value.trim()
		if (value === '') {
			alert('empty input string :-(')
			return
		}

		try {
			const rule = cCARuleRepeatBase64Importer.makeRule(value)
			cCARuleEvent.fire_event(
				this.base_name,
				cCARuleEvent.actions.update_rule,
				rule
			)
		} catch (error) {
			alert(`something went wrong:\n${error.message}`)
		}
	}
}

class cCARuleEntryControl extends cCAControlSection {
	static {
		cCAControlSection.register(
			CA_CONTROL_TAGS.rule_entry,
			this
		)
	}

	rule = null

	connectedCallback () {
		super.connectedCallback()
		if (this._subscribed)
			return
		this._subscribed = true
		cCARuleEvent.subscribe(
			this.base_name,
			[cCARuleEvent.actions.update_rule, cCARuleEvent.actions.set_boredom],
			event => this._onRuleEvent(event)
		)
	}

	_init () {
		const section = $(
			'<div>',
			{
				class: 'border-top pt-2 mb-2'
			}
		)[0]
		let id = this._child_id(LEFT_CTRL_IDS.rule_text_ID)
		const rule_label = $(
			'<label>',
			{
				for: id,
				class: 'form-label'
			}
		)[0]
		rule_label.textContent = 'Rule'
		section.append(rule_label)
		const textarea = $(
			'<textarea>',
			{
				id,
				class: 'form-control font-monospace mb-2',
				rows: 4,
				title: 'enter the rule here'
			}
		)[0]
		textarea.addEventListener(
			'input',
			() => this._onTextareaChange()
		)
		section.append(textarea)
		id = this._child_id(LEFT_CTRL_IDS.rule_type_id)
		const type_label = $(
			'<label>',
			{
				for: id,
				class: 'form-label'
			}
		)[0]
		type_label.textContent = 'Rule type'
		section.append(type_label)
		const controls = $(
			'<div>',
			{
				class: 'input-group'
			}
		)[0]
		const select = $(
			'<select>',
			{
				id,
				class: 'form-select',
				title: 'choose the rule type to enter in the box above'
			}
		)[0]
		const type_placeholder = $(
			'<option>',
			{
				selected: true,
				disabled: true,
				value: -1
			}
		)[0]
		type_placeholder.textContent = 'Rule Type'
		select.append(type_placeholder)
		const base64_option = $(
			'<option>',
			{
				value: CARULE_TYPES.base64
			}
		)[0]
		base64_option.textContent = 'base64'
		select.append(base64_option)
		const life_option = $(
			'<option>',
			{
				value: CARULE_TYPES.life
			}
		)[0]
		life_option.textContent = 'life'
		select.append(life_option)
		const wolfram_option = $(
			'<option>',
			{
				value: CARULE_TYPES.wolfram1d
			}
		)[0]
		wolfram_option.textContent = 'wolfram'
		select.append(wolfram_option)
		controls.append(select)
		const button = $(
			'<button>',
			{
				type: 'button',
				class: 'btn btn-primary',
				title: 'use the rule entered in the box above'
			}
		)[0]
		button.textContent = 'Apply'
		button.addEventListener(
			'click',
			() => this._onSetRuleClick()
		)
		controls.append(button)
		section.append(controls)
		this.replaceChildren(section)
	}

	_onRuleEvent (event) {
		cDebug.enter()
		switch (event.action) {
			case cCARuleEvent.actions.update_rule:
				this._update_rule_text(event.data)
				break

			case cCARuleEvent.actions.set_boredom:
				if (!this.rule)
					throw new eCAException('no rule is available to update')
				this.rule.boredom_count = event.data
				cCARuleEvent.fire_event(
					this.base_name,
					cCARuleEvent.actions.set_rule,
					this.rule
				)
				break
		}

		cDebug.leave()
	}

	_onSetRuleClick () {
		const textarea = this.querySelector(`#${this._child_id(LEFT_CTRL_IDS.rule_text_ID)}`)
		const rule_type_select = this.querySelector(`#${this._child_id(LEFT_CTRL_IDS.rule_type_id)}`)
		if (!rule_type_select.value) {
			alert('choose a rule type to import')
			return
		}

		const boredom_select = this.closest('ca-controls-left').querySelector(`#${this._child_id(LEFT_CTRL_IDS.boredom_ID)}`)
		boredom_select.disabled = false
		const selected = parseInt(rule_type_select.value)
		/** @type {cCARule} */ let rule
		try {
			switch (selected) {
				case CARULE_TYPES.life:
					rule = cCARuleLifeImporter.makeRule(textarea.value)
					this._fire_update_rule(rule)
					break

				case CARULE_TYPES.wolfram1d:
					rule = cCARuleWolfram1DImporter.makeRule(textarea.value)
					this._fire_update_rule(rule)
					break

				case CARULE_TYPES.base64:
					rule = cCARuleBase64ImporterV1.makeRule(textarea.value)
					if (!isNaN(boredom_select.value))
						rule.boredom_count = boredom_select.value
					else
						rule.boredom_count = CACONSTS.NO_BOREDOM

					cCARuleEvent.fire_event(
						this.base_name,
						cCARuleEvent.actions.set_rule,
						rule
					)
					break

				default:
					throw new eCAException('unknown rule type')
			}
		} catch (error) {
			alert(`something went wrong:\n${error.message}`)
			throw error
		}
	}

	_onTextareaChange () {
		const textarea = this.querySelector(`#${this._child_id(LEFT_CTRL_IDS.rule_text_ID)}`)
		const select = this.querySelector(`#${this._child_id(LEFT_CTRL_IDS.rule_type_id)}`)
		if (select.value && parseInt(select.value) === CARULE_TYPES.base64) {
			const difference = CACONSTS.CARB_V1_BASE64_LENGTH - textarea.value.length
			this.closest('ca-controls-left').querySelector(`#${this._child_id(LEFT_CTRL_IDS.status_ID)}`).textContent = `${difference} chars remaining`
		}
	}

	_fire_update_rule (rule) {
		cCARuleEvent.fire_event(
			this.base_name,
			cCARuleEvent.actions.update_rule,
			rule
		)
	}

	_update_rule_text (rule) {
		const encoded = cCARuleBase64ExporterV1.export(
			rule,
			CA_STATES.default_state
		)
		this.rule = rule
		this.querySelector(`#${this._child_id(LEFT_CTRL_IDS.rule_text_ID)}`).value = encoded
		cBrowser.copy_to_clipboard(encoded)
		this.querySelector(`#${this._child_id(LEFT_CTRL_IDS.rule_type_id)}`).value = CARULE_TYPES.base64
		this._onSetRuleClick()
	}
}

class cCABoredomControl extends cCAControlSection {
	static {
		cCAControlSection.register(
			CA_CONTROL_TAGS.boredom_control,
			this
		)
	}

	connectedCallback () {
		super.connectedCallback()
		if (this._subscribed)
			return
		this._subscribed = true
		cCARuleEvent.subscribe(
			this.base_name,
			[cCARuleEvent.actions.update_rule],
			event => this._onRuleEvent(event)
		)
	}

	_init () {
		const section = $(
			'<div>',
			{
				class: 'border-top pt-2'
			}
		)[0]
		const id = this._child_id(LEFT_CTRL_IDS.boredom_ID)
		const label = $(
			'<label>',
			{
				for: id,
				class: 'form-label'
			}
		)[0]
		label.textContent = 'Boredom'
		section.append(label)
		const select = $(
			'<select>',
			{
				id,
				class: 'form-select',
				title: 'how many times will a cell see the same neighbourhood before it gets bored and flips',
				disabled: true
			}
		)[0]
		const placeholder = $(
			'<option>',
			{
				selected: true,
				disabled: true
			}
		)[0]
		placeholder.textContent = 'Select'
		select.append(placeholder)
		const no_boredom = $(
			'<option>',
			{
				value: CACONSTS.NO_BOREDOM
			}
		)[0]
		no_boredom.textContent = 'Never'
		select.append(no_boredom)
		for (let i = 2; i < 10; i++) {
			const option = $(
				'<option>',
				{
					value: i
				}
			)[0]
			option.textContent = `${i} times`
			select.append(option)
		}

		for (let i = 10; i <= 100; i += 10) {
			const option = $(
				'<option>',
				{
					value: i
				}
			)[0]
			option.textContent = `${i} times`
			select.append(option)
		}

		select.addEventListener(
			'change',
			() => cCARuleEvent.fire_event(
				this.base_name,
				cCARuleEvent.actions.set_boredom,
				Number(select.value)
			)
		)
		section.append(select)
		this.replaceChildren(section)
	}

	_onRuleEvent (event) {
		const select = this.querySelector(`#${this._child_id(LEFT_CTRL_IDS.boredom_ID)}`)
		select.disabled = false
		select.value = event.data.boredom_count ?? CACONSTS.NO_BOREDOM
	}
}

class cCARenderingModeControl extends cCAControlSection {
	static {
		cCAControlSection.register(
			CA_CONTROL_TAGS.rendering_mode,
			this
		)
	}

	connectedCallback () {
		super.connectedCallback()
		if (this._subscribed)
			return
		this._subscribed = true
		cCARuleEvent.subscribe(
			this.base_name,
			[cCARuleEvent.actions.set_rule],
			() => this._onRuleSet()
		)
	}

	_init () {
		const section = $(
			'<div>',
			{
				class: 'border-top pt-2'
			}
		)[0]
		const id = this._child_id(LEFT_CTRL_IDS.rendering_mode_ID)
		const label = $(
			'<label>',
			{
				for: id,
				class: 'form-label'
			}
		)[0]
		label.textContent = 'Rendering mode'
		section.append(label)
		const select = $(
			'<select>',
			{
				id,
				class: 'form-select',
				'aria-label': 'Rendering mode',
				disabled: true
			}
		)[0]
		for (const name in CA_RENDERING_MODES) {
			const mode = CA_RENDERING_MODES[name]
			select.append(new Option(
				mode.label,
				mode.id
			))
		}

		select.addEventListener(
			'change',
			() => cCACanvasEvent.fire_event(
				this.base_name,
				cCACanvasEvent.actions.set_color_mode,
				Number(select.value)
			)
		)
		section.append(select)
		this.replaceChildren(section)
	}

	_onRuleSet () {
		this.querySelector(`#${this._child_id(LEFT_CTRL_IDS.rendering_mode_ID)}`).disabled = false
	}
}

class cCAControlsL extends HTMLElement {
	base_name = null

	static {
		cCAControlSection.register(
			CA_CONTROL_TAGS.controls_left,
			this
		)
	}

	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		this.base_name = this.getAttribute(CA_CONTROL_ATTRIBUTES.base_name)
		if (!this.base_name)
			throw new Error('base name not provided')

		this.classList.add(
			'card',
			'CAControls'
		)
		this._init()
	}

	_child_id (suffix) {
		return `${this.id}${suffix}`
	}

	_init () {
		const header = $(
			'<div>',
			{
				class: 'card-header d-flex flex-wrap align-items-center gap-2 py-1 px-2'
			}
		)[0]
		const heading = $('<span>')[0]
		heading.textContent = 'Rule'
		const status = $(
			'<span>',
			{
				id: this._child_id(LEFT_CTRL_IDS.status_ID),
				class: 'small text-body-secondary',
				'aria-live': 'polite'
			}
		)[0]
		status.textContent = ' ??'
		header.append(
			heading,
			status
		)

		const content = $(
			'<div>',
			{
				class: 'card-body p-2'
			}
		)[0]
		const id_prefix = this.id || ''
		for (const tag of [
			CA_CONTROL_TAGS.rule_presets,
			CA_CONTROL_TAGS.word_repeater,
			CA_CONTROL_TAGS.rule_entry,
			CA_CONTROL_TAGS.boredom_control,
			CA_CONTROL_TAGS.rendering_mode
		]) {
			const component = document.createElement(tag)
			component.setAttribute(
				CA_CONTROL_ATTRIBUTES.id_prefix,
				id_prefix
			)
			component.setAttribute(
				CA_CONTROL_ATTRIBUTES.base_name,
				this.base_name
			)
			content.append(component)
		}

		this.replaceChildren(
			header,
			content
		)
	}
}

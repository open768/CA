'use strict'
/**************************************************************************
Copyright (C) Chicken Katsu 2013-2026
This code is protected by the terms of the
Creative Commons Attribution 4.0 International License
https://creativecommons.org/licenses/by/4.0/legalcode
For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk
// USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED
**************************************************************************/

class cCAGridStateInit extends HTMLElement {
	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		this.base_name = this.getAttribute('base-name')
		if (!this.base_name)
			throw new Error('base name not provided')

		this.classList.add('card')
		this._init()
	}

	onInitClick (event) {
		const selected = parseInt(event.target.value)
		cCAActionEvent.fire_event(
			this.base_name,
			cCAActionEvent.actions.grid_init,
			selected
		)
	}

	_init () {
		const header = $(
			'<div>',
			{
				class: 'card-header py-1 px-2'
			}
		)[0]
		header.textContent = 'initialise'

		const body = $(
			'<div>',
			{
				class: 'card-body p-2'
			}
		)[0]

		const select = $(
			'<select>',
			{
				class: 'form-select',
				'aria-label': 'Initial grid pattern',
				title: 'choose a pattern to initialise the grid with'
			}
		)[0]

		const placeholder = $(
			'<option>',
			{
				selected: true,
				disabled: true,
				value: -1
			}
		)[0]
		placeholder.textContent = 'Initialise'
		select.append(placeholder)
		for (const name in GRID_INIT_TYPES) {
			const item = GRID_INIT_TYPES[name]
			const option = $(
				'<option>',
				{
					value: item.id
				}
			)[0]
			option.textContent = item.label
			select.append(option)
		}

		select.addEventListener(
			'change',
			event => this.onInitClick(event)
		)
		body.append(select)
		this.replaceChildren(
			header,
			body
		)
	}
}

customElements.define(
	'ca-grid-init',
	cCAGridStateInit
)

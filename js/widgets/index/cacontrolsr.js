'use strict'
/**************************************************************************
Copyright (C) Chicken Katsu 2013-2026
This code is protected by the terms of the
Creative Commons Attribution 4.0 International License
https://creativecommons.org/licenses/by/4.0/legalcode
For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk
// USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED
**************************************************************************/

class cCAControlsR extends HTMLElement {
	base_name = null

	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		this.base_name = this.getAttribute('base-name')
		if (!this.base_name)
			throw new Error('base name not provided')

		this.classList.add(
			'd-flex',
			'flex-column',
			'gap-2'
		)

		if (!customElements.get('ca-status'))
			throw new Error('ca-status is missing, check includes')
		if (!customElements.get('ca-chart'))
			throw new Error('ca-chart is missing, check includes')
		if (!customElements.get('ca-remote-controls'))
			throw new Error('ca-remote-controls is missing, check includes')

		this._init()
	}

	_init () {
		const status = document.createElement('ca-status')
		status.setAttribute(
			'base-name',
			this.base_name
		)

		const chart = document.createElement('ca-chart')
		chart.setAttribute(
			'base-name',
			this.base_name
		)

		const controls = document.createElement('ca-remote-controls')
		controls.setAttribute(
			'base-name',
			this.base_name
		)

		this.append(
			status,
			chart,
			controls
		)
	}
}

customElements.define(
	'ca-controls-right',
	cCAControlsR
)

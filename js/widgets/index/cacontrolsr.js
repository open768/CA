'use strict'
/**************************************************************************
Copyright (C) Chicken Katsu 2013-2026
This code is protected by copyright under the terms of the
Creative Commons Attribution 4.0 International License
https://creativecommons.org/licenses/by/4.0/legalcode
For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk
// USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED
**************************************************************************/

// ###################################################################
// #
// ###################################################################
class cCAControlsR extends cJQueryWidgetClass {
	grid = null
	base_name = null

	//* **************************************************************
	constructor (poOptions, poElement) {
		super(
			poOptions,
			poElement
		)
		this.base_name = poOptions.base_name

		const oElement = this.element

		// set basic stuff
		oElement.addClass('d-flex flex-column gap-2')

		// check dependencies
		if (!customElements.get('ca-status'))
			$.error('ca-status is missing, check includes')

		if (!customElements.get('ca-chart'))
			$.error('ca-chart is missing, check includes')

		if (!customElements.get('ca-remote-controls'))
			$.error('ca-remote-controls is missing, check includes')

		// put something in the widget
		this._init()
	}

	//* **************************************************************
	//* Privates
	//* **************************************************************
	_init () {
		let oDiv
		let oElement

		oElement = this.element

		// --status-------------------------------------------------
		oDiv = document.createElement('ca-status')
		oDiv.setAttribute('base-name', this.base_name)
		oElement[0].append(oDiv)

		// ---chart----------------------------------------------------------
		oDiv = document.createElement('ca-chart')
		oDiv.setAttribute('base-name', this.base_name)
		oElement[0].append(oDiv)

		// --controls------------------------------------------------
		oDiv = document.createElement('ca-remote-controls')
		oDiv.setAttribute('base-name', this.base_name)
		oElement[0].append(oDiv)
	}
}

// ###################################################################
// #
// ###################################################################
$.widget(
	'ck.cacontrolsr',
	{
		options: {
			base_name: null
		},
		_create: function () {
			// checks
			const oOptions = this.options
			if (!oOptions.base_name)
				$.error('base name not provided')

			new cCAControlsR(
				oOptions,
				this.element
			) // call widgetclass
		}
	}
)

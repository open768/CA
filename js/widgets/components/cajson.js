'use strict'

/**************************************************************************
Copyright (C) Chicken Katsu 2013-2026
This code is protected by the terms of the
Creative Commons Attribution 4.0 International License
https://creativecommons.org/licenses/by/4.0/legalcode
For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk
// USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED
**************************************************************************/

class cCAJson extends HTMLElement {
	grid = null
	base_name = null
	create_button = true
	paste_button = false

	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		this.base_name = this.getAttribute('base-name')
		if (!this.base_name)
			throw new Error('base name not provided')

		this.create_button = this.getAttribute('create-button') !== 'false'
		this.paste_button = this.hasAttribute('paste-button') && this.getAttribute('paste-button') !== 'false'
		this.classList.add('card')
		this._init()
		cCACanvasEvent.subscribe(
			this.base_name,
			[cCACanvasEvent.actions.set_grid],
			event => this._onCanvasEvent(event)
		)
	}

	_init () {
		const body_id = `ca-json-body-${cCAJson._nextId++}`
		const header = document.createElement('div')
		header.className = 'card-header text-bg-primary p-0'

		const toggle = document.createElement('button')
		toggle.type = 'button'
		toggle.className = 'btn btn-primary w-100 text-start'
		toggle.setAttribute(
			'aria-expanded',
			'false'
		)
		toggle.setAttribute(
			'aria-controls',
			body_id
		)
		toggle.textContent = 'JSON +'
		toggle.addEventListener(
			'click',
			() => this._showHide()
		)
		header.append(toggle)
		this._toggle = toggle

		const body = document.createElement('div')
		body.id = body_id
		body.className = 'card-body'
		body.hidden = true
		this._body = body

		const textarea = document.createElement('textarea')
		textarea.className = 'form-control font-monospace mb-2'
		textarea.rows = 8
		textarea.title = 'JSON goes here'
		textarea.setAttribute(
			'aria-label',
			'Grid JSON'
		)
		this._textarea = textarea
		body.append(textarea)

		const actions = document.createElement('div')
		actions.className = 'd-flex flex-wrap gap-2'
		if (this.create_button)
			actions.append(this._make_button(
				'Create',
				() => this._onClickExport(),
				'btn-outline-primary'
			))

		if (this.paste_button)
			actions.append(this._make_button(
				'Paste',
				() => this._onClickPaste(),
				'btn-outline-primary'
			))

		actions.append(this._make_button(
			'Import',
			() => this._onClickImport(),
			'btn-primary'
		))
		body.append(actions)
		this.replaceChildren(
			header,
			body
		)
	}

	_make_button (label, callback, style) {
		const button = document.createElement('button')
		button.type = 'button'
		button.className = `btn ${style}`
		button.textContent = label
		button.addEventListener(
			'click',
			callback
		)
		return button
	}

	_showHide () {
		const expanded = this._toggle.getAttribute('aria-expanded') !== 'true'
		this._body.hidden = !expanded
		this._toggle.setAttribute(
			'aria-expanded',
			String(expanded)
		)
		this._toggle.textContent = expanded ? 'JSON −' : 'JSON +'
	}

	_onClickExport () {
		cDebug.enter()
		if (this.grid == null) {
			alert('cant create json - grid is not set')
			throw new Error('cant create json - grid is not set')
		} else if (!this.grid.get_rule()) {
			alert('no rule set')
			throw new Error('cant create json - rule is not set')
		} else
			this._create_json()

		cDebug.leave()
	}

	_onClickImport () {
		cDebug.enter()
		const json_text = this._textarea.value
		if (json_text === '') {
			alert('no JSON to import')
			return
		}

		let json
		try {
			json = JSON.parse(json_text)
		} catch (error) {
			alert('unable to import JSON')
			throw error
		}

		const grid = cCAGridJSONImporter.populate(
			this.base_name,
			json
		)
		cCAActionEvent.fire_event(
			this.base_name,
			cCAActionEvent.notify.import_grid,
			grid
		)
		cDebug.leave()
	}

	async _onCanvasEvent (event) {
		cDebug.enter()
		if (event.action === cCACanvasEvent.actions.set_grid)
			this.grid = event.data

		cDebug.leave()
	}

	async _create_json () {
		cDebug.enter()
		const json = cCAGridJSONExporter.export(this.grid)
		const json_text = JSON.stringify(json)
		this._textarea.value = json_text
		await cBrowser.copy_to_clipboard(json_text)
		alert('JSON has been copied to the clipboard')
		cDebug.leave()
	}

	async _onClickPaste () {
		cDebug.enter()
		const json_text = await cBrowser.read_clipboard_json()
		if (json_text)
			this._textarea.value = json_text
		else
			alert('no valid JSON found in clipboard')

		cDebug.leave()
	}
}

cCAJson._nextId = 1
customElements.define(
	'ca-json',
	cCAJson
)

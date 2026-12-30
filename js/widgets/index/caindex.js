'use strict'
/**************************************************************************
Copyright (C) Chicken Katsu 2013-2026
This code is protected by the terms of the
Creative Commons Attribution 4.0 International License
https://creativecommons.org/licenses/by/4.0/legalcode
For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk
// USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED
**************************************************************************/

class cIndexWidget extends HTMLElement {
	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		if (typeof cCARule !== 'function')
			throw new Error('missing cCARule class')

		const name = this.getAttribute('name')
		if (!name)
			throw new Error('missing name')

		this.options = {
			name,
			cols: Number(this.getAttribute('cols')) || 100,
			rows: Number(this.getAttribute('rows')) || 100,
			cell_size: Number(this.getAttribute('cell-size')) || 5
		}
		this._render()
		cBrowser.get_clipboard_permissions(true)
		cCAActionEvent.fire_event(
			name,
			cCAActionEvent.actions.ready,
			null
		)
	}

	_render () {
		const {
			name, cols, rows, cell_size
		} = this.options
		const settings_id = `${this.id || 'ca-index'}-settings`
		const heading_id = `${settings_id}-heading`

		const settings_rail = document.createElement('aside')
		settings_rail.className = 'ca-settings-rail flex-shrink-0 align-self-stretch d-flex position-relative'
		settings_rail.setAttribute(
			'aria-label',
			'Settings'
		)
		const settings_button = document.createElement('button')
		settings_button.type = 'button'
		settings_button.className = 'ca-settings-toggle btn btn-outline-secondary d-flex align-items-start justify-content-center'
		settings_button.title = 'Open settings'
		settings_button.setAttribute(
			'aria-label',
			'Open settings'
		)
		settings_button.setAttribute(
			'data-bs-toggle',
			'offcanvas'
		)
		settings_button.setAttribute(
			'data-bs-target',
			`#${settings_id}`
		)
		settings_button.setAttribute(
			'aria-expanded',
			'false'
		)
		settings_button.setAttribute(
			'aria-controls',
			settings_id
		)
		settings_button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg>'
		settings_rail.append(settings_button)

		const settings_panel = document.createElement('div')
		settings_panel.id = settings_id
		settings_panel.className = 'offcanvas offcanvas-start ca-settings-panel'
		settings_panel.tabIndex = -1
		settings_panel.setAttribute(
			'aria-labelledby',
			heading_id
		)
		for (const event_name of ['show.bs.offcanvas', 'hide.bs.offcanvas'])
			settings_panel.addEventListener(
				event_name,
				event => {
					const expanded = event.type === 'show'
					const label = expanded ? 'Close settings' : 'Open settings'
					settings_button.setAttribute(
						'aria-expanded',
						String(expanded)
					)
					settings_button.setAttribute(
						'aria-label',
						label
					)
					settings_button.title = label
				}
			)

		const settings_header = document.createElement('div')
		settings_header.className = 'offcanvas-header'
		const settings_title = document.createElement('h2')
		settings_title.id = heading_id
		settings_title.className = 'offcanvas-title h5'
		settings_title.textContent = 'Settings'
		settings_header.append(settings_title)
		const close_button = document.createElement('button')
		close_button.type = 'button'
		close_button.className = 'btn-close'
		close_button.setAttribute(
			'data-bs-dismiss',
			'offcanvas'
		)
		close_button.setAttribute(
			'aria-label',
			'Close settings'
		)
		settings_header.append(close_button)

		const settings_body = document.createElement('div')
		settings_body.className = 'offcanvas-body'
		const left_controls = document.createElement('ca-controls-left')
		left_controls.id = 'leftControl'
		left_controls.style.width = '350px'
		left_controls.style.maxWidth = '100%'
		left_controls.setAttribute(
			'base-name',
			name
		)
		settings_body.append(left_controls)

		const grid_section = document.createElement('section')
		grid_section.className = 'mt-3'
		grid_section.setAttribute(
			'aria-label',
			'Grid'
		)
		const grid_heading = document.createElement('h3')
		grid_heading.className = 'h6 mb-2'
		grid_heading.textContent = 'Grid'
		grid_section.append(grid_heading)
		const grid_init = document.createElement('ca-grid-init')
		grid_init.setAttribute(
			'base-name',
			name
		)
		grid_section.append(grid_init)
		settings_body.append(grid_section)
		settings_panel.append(
			settings_header,
			settings_body
		)

		const top_container = document.createElement('div')
		top_container.className = 'd-flex flex-wrap align-items-start gap-3 position-relative'
		top_container.append(
			settings_rail,
			settings_panel
		)

		const canvas_cell = document.createElement('div')
		canvas_cell.className = 'flex-shrink-0'
		const canvas = document.createElement('ca-canvas')
		canvas.title = 'this is where the magic happens'
		canvas.setAttribute(
			'cols',
			cols
		)
		canvas.setAttribute(
			'rows',
			rows
		)
		canvas.setAttribute(
			'cell-size',
			cell_size
		)
		canvas.setAttribute(
			'base-name',
			name
		)
		canvas_cell.append(canvas)
		top_container.append(canvas_cell)

		const right_cell = document.createElement('div')
		right_cell.className = 'flex-shrink-0'
		const right_controls = document.createElement('ca-controls-right')
		right_controls.style.width = '240px'
		right_controls.id = 'rightControl'
		right_controls.setAttribute(
			'base-name',
			name
		)
		right_cell.append(right_controls)
		top_container.append(right_cell)

		const bottom_container = document.createElement('div')
		bottom_container.className = 'mt-3'
		const json_cell = document.createElement('div')
		json_cell.className = 'w-100'
		const json = document.createElement('ca-json')
		json.setAttribute(
			'base-name',
			name
		)
		json.title = 'json will appear here'
		json_cell.append(json)
		bottom_container.append(json_cell)
		this.replaceChildren(
			top_container,
			bottom_container
		)
	}
}

customElements.define(
	'ca-index',
	cIndexWidget
)

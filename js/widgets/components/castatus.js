'use strict'
/**************************************************************************
Copyright (C) Chicken Katsu 2013-2026
This code is protected by copyright under the terms of the
Creative Commons Attribution 4.0 International License
https://creativecommons.org/licenses/by/4.0/legalcode
For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk
// USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED
**************************************************************************/

class cCAStatusTypes {
	static ACTIVE_ID = 'A'
	static CHANGED_ID = 'C'
	static RUNS_ID = 'R'
	static HEAP_ID = 'H'
}

class cCAStatusWidgetElement extends HTMLElement {
	base_name = null
	HEAP_INTERVAL = 100
	heap_timer_running = false
	stop_heap_timer = false
	_heap_timeout = null

	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		this.base_name = this.getAttribute('base-name')
		if (!this.base_name)
			throw new Error('base name not provided')

		this.classList.add('card')
		this._init()
		cCACanvasEvent.subscribe(
			this.base_name,
			[cCACanvasEvent.actions.grid_status],
			event => this.onCanvasEvent(event)
		)
		cCAActionEvent.subscribe(
			this.base_name,
			[cCAActionEvent.actions.control],
			event => this.onActionEvent(event)
		)
	}

	disconnectedCallback () {
		if (this._heap_timeout !== null)
			clearTimeout(this._heap_timeout)
		this._heap_timeout = null
		this.heap_timer_running = false
		this.stop_heap_timer = false
	}

	async onHeapTimer () {
		this._heap_timeout = null
		if (!this.isConnected)
			return

		cDebug.write('heap timer running')
		const heap_bytes = await cBrowser.getHeapMemoryUsed()
		const heap_value = cCommon.bytesToSize(heap_bytes)
		this._set_value(
			cCAStatusTypes.HEAP_ID,
			heap_value
		)
		cDebug.write(`heap: ${heap_value}`)

		if (this.stop_heap_timer || !this.isConnected) {
			this.heap_timer_running = false
			this.stop_heap_timer = false
		} else
			this._heap_timeout = setTimeout(
				() => this.onHeapTimer(),
				this.HEAP_INTERVAL
			)

	}

	async onActionEvent (event) {
		if (event.action !== cCAActionEvent.actions.control)
			return

		switch (event.data) {
			case cCAActionEvent.control_actions.play:
				if (this.heap_timer_running)
					cDebug.warn('heap timer already running')
				else {
					this.heap_timer_running = true
					this._heap_timeout = setTimeout(
						() => this.onHeapTimer(),
						this.HEAP_INTERVAL
					)
				}

				break

			case cCAActionEvent.control_actions.stop:
				this.stop_heap_timer = true
				break
		}
	}

	async onCanvasEvent (event) {
		if (event.action !== cCACanvasEvent.actions.grid_status || !event.data)
			return

		this._set_value(
			cCAStatusTypes.ACTIVE_ID,
			event.data.active
		)
		this._set_value(
			cCAStatusTypes.CHANGED_ID,
			event.data.changed
		)
		this._set_value(
			cCAStatusTypes.RUNS_ID,
			event.data.runs
		)
	}

	_set_value (id, value) {
		const target = this.querySelector(`[data-status="${id}"]`)
		if (target)
			target.textContent = value
	}

	_add_row (tbody, id, label) {
		const row = $('<tr>')[0]
		const label_cell = $(
			'<td>',
			{
				class: 'text-end text-nowrap pe-2',
				css: {
					width: '1%'
				}
			}
		)[0]
		label_cell.textContent = label

		const value_cell = $(
			'<td>',
			{
				'data-status': id
			}
		)[0]
		value_cell.textContent = '??'
		row.append(
			label_cell,
			value_cell
		)
		tbody.append(row)
	}

	_init () {
		const header = $(
			'<div>',
			{
				class: 'card-header py-1 px-2'
			}
		)[0]
		header.textContent = 'Status'

		const body = $(
			'<div>',
			{
				class: 'card-body p-2'
			}
		)[0]

		const table = $(
			'<table>',
			{
				class: 'table table-sm table-borderless mb-0'
			}
		)[0]
		const tbody = $('<tbody>')[0]
		table.append(tbody)
		this._add_row(
			tbody,
			cCAStatusTypes.ACTIVE_ID,
			'Active'
		)
		this._add_row(
			tbody,
			cCAStatusTypes.CHANGED_ID,
			'Changed'
		)
		this._add_row(
			tbody,
			cCAStatusTypes.RUNS_ID,
			'Runs'
		)
		this._add_row(
			tbody,
			cCAStatusTypes.HEAP_ID,
			'Heap'
		)
		body.append(table)
		this.replaceChildren(
			header,
			body
		)
	}
}

customElements.define(
	'ca-status',
	cCAStatusWidgetElement
)

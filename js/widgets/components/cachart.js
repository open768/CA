'use strict'
/**************************************************************************
Copyright (C) Chicken Katsu 2013-2026
This code is protected by copyright under the terms of the
Creative Commons Attribution 4.0 International License
https://creativecommons.org/licenses/by/4.0/legalcode
For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk
// USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED
**************************************************************************/

class cCAChart extends HTMLElement {
	runs = 0
	vis_data = null
	chart = null
	_modal_element = null
	_modal_chart_element = null
	_modal_chart = null
	_modal_open = false
	_popover = null
	_detail_resize = () => this._resize_detail()

	static get observedAttributes () {
		return ['base-name', 'width', 'height']
	}

	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		this.base_name = this.getAttribute('base-name')
		this.options = {
			width: Number(this.getAttribute('width')) || 240,
			height: Number(this.getAttribute('height')) || 100
		}
		if (!this.base_name)
			throw new Error('base name not provided')
		if (typeof uPlot === 'undefined')
			throw new Error('uPlot library is missing! check includes')

		this.classList.add(
			'card',
			'CAChart'
		)
		this.style.width = `${this.options.width}px`
		this.setAttribute(
			'role',
			'button'
		)
		this.setAttribute(
			'tabindex',
			'0'
		)
		this.setAttribute(
			'aria-haspopup',
			'dialog'
		)
		this.setAttribute(
			'aria-label',
			'Open activity chart in detail'
		)
		this.addEventListener(
			'click',
			() => this._open_detail()
		)
		this.addEventListener(
			'keydown',
			event => {
				if (event.target === this && (event.key === 'Enter' || event.key === ' ')) {
					event.preventDefault()
					this._open_detail()
				}
			}
		)

		const header = document.createElement('div')
		header.className = 'card-header py-1 px-2'
		header.textContent = 'activity'
		this._chart_element = document.createElement('div')
		this._chart_element.className = 'p-0'
		this._chart_element.style.width = `${this.options.width}px`
		this.append(
			header,
			this._chart_element
		)
		this._clear_chart()

		cCAActionEvent.subscribe(
			this.base_name,
			[cCAActionEvent.actions.grid_init],
			event => this.onActionEvent(event)
		)
		cCARuleEvent.subscribe(
			this.base_name,
			[cCARuleEvent.actions.set_rule],
			event => this.onRuleEvent(event)
		)
		cCACanvasEvent.subscribe(
			this.base_name,
			[cCACanvasEvent.actions.grid_status],
			event => this.onCanvasEvent(event)
		)
	}

	_create_data () {
		if (this.vis_data)
			return
		this._chart_element.replaceChildren()
		this.vis_data = [[], [], []]
		this.chart = new uPlot(
			this._plot_options(
				this.options.width,
				this.options.height
			),
			this.vis_data,
			this._chart_element
		)
	}

	_plot_options (width, height, detail = false) {
		return {
			width, height,
			legend: {
				show: false
			},
			plugins: [this._point_popover(detail)],
			scales: {
				x: {
					time: false
				},
				y: {
					range: (chart, min, max) => [0, Math.max(
						1,
						max
					) * 1.1]
				}
			},
			series: [{
				label: 'Run'
			}, {
				label: 'changed', stroke: '#3366cc', width: 1
			}, {
				label: 'active', stroke: '#dc3912', width: 1
			}],
			axes: [
				{
					size: detail ? 48 : 24, label: detail ? 'Run' : undefined, font: detail ? '12px sans-serif' : '10px sans-serif', values: (chart, splits) => splits.map(value => Number.isInteger(value) ? String(value) : '')
				},
				{
					size: detail ? 64 : 42, label: detail ? 'Cells' : undefined, space: detail ? 40 : 25, font: detail ? '12px sans-serif' : '10px sans-serif'
				}
			]
		}
	}

	_point_popover (detail) {
		let popover
		let values
		const hide = () => {
			if (popover)
				popover.hidden = true
		}

		return {
			hooks: {
				init: [() => {
					popover = document.createElement('div')
					popover.className = 'CAChartPopover'
					popover.hidden = true
					popover.setAttribute(
						'role',
						'tooltip'
					)
					popover.innerHTML = '<div>Run: <strong></strong></div><div class="changed">Changed: <strong></strong></div><div class="active">Active: <strong></strong></div>'
					values = popover.querySelectorAll('strong')
					document.body.append(popover)
					if (!detail)
						this._popover = popover
					window.addEventListener(
						'scroll',
						hide,
						true
					)
				}],
				setCursor: [plot => {
					const cursor = plot.cursor
					if (cursor.idx == null || cursor.left < 0 || cursor.top < 0 || (!detail && this._modal_element?.classList.contains('show'))) {
						hide(); return
					}

					for (let i = 0; i < 3; i++)
						values[i].textContent = plot.data[i][cursor.idx]
					popover.hidden = false
					const bounds = plot.over.getBoundingClientRect()
					popover.style.left = `${Math.max(
						8,
						Math.min(
							window.innerWidth - popover.offsetWidth - 8,
							bounds.left + cursor.left + 12
						)
					)}px`
					popover.style.top = `${Math.max(
						8,
						Math.min(
							window.innerHeight - popover.offsetHeight - 8,
							bounds.top + cursor.top + 12
						)
					)}px`
				}],
				destroy: [() => {
					window.removeEventListener(
						'scroll',
						hide,
						true
					)
					popover.remove()
					if (!detail)
						this._popover = null
				}]
			}
		}
	}

	_open_detail () {
		if (this._popover)
			this._popover.hidden = true
		if (!this._modal_element) {
			const modal = document.createElement('div')
			modal.className = 'modal fade CAChart'
			modal.tabIndex = -1
			modal.setAttribute(
				'aria-hidden',
				'true'
			)
			const titleId = `CAChartTitle${cCAChart._nextId++}`
			modal.setAttribute(
				'aria-labelledby',
				titleId
			)
			modal.innerHTML = `<div class="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable"><div class="modal-content"><div class="modal-header"><h5 class="modal-title" id="${titleId}">activity</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body"><div class="CAChartDetail"></div></div></div></div>`
			document.body.append(modal)
			this._modal_element = modal
			this._modal_chart_element = modal.querySelector('.CAChartDetail')
			modal.addEventListener(
				'shown.bs.modal',
				() => {
					this._modal_open = true
					this._render_detail()
					window.addEventListener(
						'resize',
						this._detail_resize
					)
				}
			)
			modal.addEventListener(
				'hidden.bs.modal',
				() => {
					this._modal_open = false
					this._clear_detail()
					window.removeEventListener(
						'resize',
						this._detail_resize
					)
					this.focus()
				}
			)
		}

		window.bootstrap.Modal.getOrCreateInstance(this._modal_element).show()
	}

	_detail_size () {
		return {
			width: this._modal_chart_element.clientWidth, height: Math.max(
				100,
				Math.min(
					480,
					window.innerHeight - 220
				)
			)
		}
	}

	_render_detail () {
		if (!this._modal_open)
			return
		if (!this.vis_data) {
			this._modal_chart_element.textContent = 'Waiting for Data ...'; return
		}

		if (!this._modal_chart) {
			const size = this._detail_size()
			this._modal_chart_element.replaceChildren()
			this._modal_chart = new uPlot(
				this._plot_options(
					size.width,
					size.height,
					true
				),
				this.vis_data,
				this._modal_chart_element
			)
		} else
			this._modal_chart.setData(this.vis_data)
	}

	_resize_detail () {
		if (this._modal_chart && this._modal_open)
			this._modal_chart.setSize(this._detail_size())
	}
	_clear_detail () {
		if (this._modal_chart)
			this._modal_chart.destroy()
		this._modal_chart = null
		if (this._modal_chart_element)
			this._modal_chart_element.textContent = 'Waiting for Data ...'
	}

	async onCanvasEvent (event) {
		cDebug.enter()
		if (event.action === cCACanvasEvent.actions.grid_status) {
			cDebug.write('status action')
			if (!event.data) {
				cDebug.extra_debug('no data'); cDebug.leave(); return
			}

			this._create_data()
			this.vis_data[0].push(this.runs)
			this.vis_data[1].push(event.data.changed)
			this.vis_data[2].push(event.data.active)
			this.chart.setData(this.vis_data)
			this._render_detail()
			this.runs++
		}

		cDebug.leave()
	}
	async onRuleEvent (event) {
		cDebug.enter(); if (event.action === cCARuleEvent.actions.set_rule) {
			cDebug.write('set_rule action'); this._clear_chart()
		}

		cDebug.leave()
	}
	async onActionEvent (event) {
		cDebug.enter(); if (event.action === cCAActionEvent.actions.grid_init) {
			cDebug.write('grid_init action'); this._clear_chart()
		}

		cDebug.leave()
	}
	_clear_chart () {
		if (this.chart)
			this.chart.destroy()
		this._clear_detail()
		this.vis_data = null
		this.chart = null
		this.runs = 0
		if (this._chart_element)
			this._chart_element.textContent = 'Waiting for Data ...'
	}
}
cCAChart._nextId = 1
customElements.define(
	'ca-chart',
	cCAChart
)

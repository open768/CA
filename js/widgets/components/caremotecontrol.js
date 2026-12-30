'use strict'
/**************************************************************************
Copyright (C) Chicken Katsu 2013-2026
This code is protected by the terms of the
Creative Commons Attribution 4.0 International License
https://creativecommons.org/licenses/by/4.0/legalcode
For licenses that allow for commercial use please contact cluck@chickenkatsu.co.uk
// USE AT YOUR OWN RISK - NO GUARANTEES OF ANY FORM ARE EITHER EXPRESSED OR IMPLIED
**************************************************************************/

class cCARemoteControls extends HTMLElement {
	static buttonNames = {
		play: 'P',
		stop: 'O',
		step: 'E'
	}

	base_name = null
	rule_set = false
	grid_set = false

	connectedCallback () {
		if (this._initialized)
			return
		this._initialized = true
		this.base_name = this.getAttribute('base-name')
		if (!this.base_name)
			throw new Error('base name not provided')

		this.classList.add('card')
		this._init()
		cCARuleEvent.subscribe(
			this.base_name,
			[cCARuleEvent.actions.set_rule],
			event => this.onRuleEvent(event)
		)
		cCACanvasEvent.subscribe(
			this.base_name,
			[cCACanvasEvent.actions.set_grid],
			event => this.onCanvasEvent(event)
		)
		cCAGridEvent.subscribe(
			this.base_name,
			[cCAGridEvent.notify.nochange, cCAGridEvent.notify.repeatPattern],
			event => this.onGridEvent(event)
		)
	}

	onClickControl (action) {
		if (!this.rule_set) {
			alert('set a rule first!!')
			return
		}

		switch (action) {
			case cCAActionEvent.control_actions.stop:
				this._enable_controls(false)
				break

			case cCAActionEvent.control_actions.play:
				this._enable_controls(true)
				break
		}

		cCAActionEvent.fire_event(
			this.base_name,
			cCAActionEvent.actions.control,
			action
		)
	}

	async onCanvasEvent (event) {
		cDebug.enter()
		if (event.action === cCACanvasEvent.actions.set_grid) {
			this.grid_set = true
			this._enable_buttons()
		}
		cDebug.leave()
	}

	async onRuleEvent (event) {
		if (event.action === cCARuleEvent.actions.set_rule) {
			this.rule_set = true
			this._enable_buttons()
		}
	}

	async onGridEvent (event) {
		switch (event.action) {
			case cCAGridEvent.notify.nochange:
			case cCAGridEvent.notify.repeatPattern:
				this._enable_controls(false)
		}
	}

	_enable_buttons () {
		if (this.grid_set && this.rule_set)
			this._enable_controls(false)
	}

	_enable_controls (running) {
		this.querySelector('[data-control="P"]').disabled = running
		this.querySelector('[data-control="E"]').disabled = running
		this.querySelector('[data-control="O"]').disabled = !running
	}

	_add_button (id, icon_path, title, action) {
		const button = document.createElement('button')
		button.type = 'button'
		button.className = 'btn btn-outline-primary ca-playback-control'
		button.setAttribute('aria-label', title)
		button.title = title
		button.dataset.control = id
		button.disabled = true
		button.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="${icon_path}"/></svg>`
		button.addEventListener(
			'click',
			() => this.onClickControl(action)
		)
		return button
	}

	_init () {
		const header = document.createElement('div')
		header.className = 'card-header py-1 px-2'
		header.textContent = 'Controls'

		const body = document.createElement('div')
		body.className = 'card-body p-2 d-flex gap-2'
		body.append(
			this._add_button(
				cCARemoteControls.buttonNames.stop,
				'M5 5h14v14H5z',
				'stop',
				cCAActionEvent.control_actions.stop
			),
			this._add_button(
				cCARemoteControls.buttonNames.play,
				'M7 4l14 8-14 8z',
				'play',
				cCAActionEvent.control_actions.play
			),
			this._add_button(
				cCARemoteControls.buttonNames.step,
				'M4 4l12 8-12 8z M17 4h3v16h-3z',
				'step',
				cCAActionEvent.control_actions.step
			)
		)
		this.replaceChildren(header, body)
	}
}

customElements.define(
	'ca-remote-controls',
	cCARemoteControls
)

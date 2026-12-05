'use strict';
var RequestMediaRenderer = require('../lib.base.requestMediaRenderer');

module.exports = class Request_TogglePlayPause extends RequestMediaRenderer {
    constructor() {
        super();
    }


    runAction(_resolve, _reject, _mediaRendererVirtual, _mediaRendererRoom, _roomUdn) {
        var self = this;
        var mute = 0;

        // a room which is not part of any zone (e.g. Spotify single room mode, see #96) has no virtual renderer,
        // so it is controlled on the speaker itself
        var mediaRenderer = _mediaRendererVirtual ? _mediaRendererVirtual : _mediaRendererRoom;

        if (mediaRenderer && mediaRenderer.rendererState) {
            if (mediaRenderer.rendererState.TransportState == "PLAYING") {
                mediaRenderer.pause(this.waitTillConfirmed()).then(function (_data) {
                    _resolve(_data);
                }).catch(function (_data) {
                    _reject(_data);
                });
            }
            else {
                mediaRenderer.play(this.waitTillConfirmed()).then(function (_data) {
                    _resolve(_data);
                }).catch(function (_data) {
                    _reject(_data);
                });
            }
        }
        else {
            this.logError("No renderer state available for " + this.action);
            _reject(new Error("No renderer state available for " + this.action));
        }
    }
}
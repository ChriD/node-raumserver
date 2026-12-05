'use strict'; 
var RequestMediaRenderer = require('../lib.base.requestMediaRenderer');

module.exports = class Request_Pause extends RequestMediaRenderer
{
    constructor()
    {
        super();
    }
    
    
    isAllowedForRoomRenderer()
    {
        return false;
    }
    
    
    // a room which is not part of any zone (e.g. Spotify single room mode, see #96) is controlled on the speaker itself
    isAllowedForUnassignedRoomRenderer()
    {
        return true;
    }
    
    
    runAction(_resolve, _reject, _mediaRendererVirtual, _mediaRendererRoom, _roomUdn)
    {
        var mediaRenderer = _mediaRendererVirtual ? _mediaRendererVirtual : _mediaRendererRoom;
        mediaRenderer.pause(this.waitTillConfirmed()).then(function(_data){
                _resolve(_data);
            }).catch(function(_data){
                _reject(_data);
            });
    }
}
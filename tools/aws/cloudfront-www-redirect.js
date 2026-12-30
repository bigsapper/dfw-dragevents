// CloudFront Function (viewer request): 301 www.dfw-dragevents.com to the apex domain.
function handler(event) {
  var request = event.request;
  var host = request.headers.host && request.headers.host.value;

  if (host !== 'www.dfw-dragevents.com') {
    return request;
  }

  var query = [];
  Object.keys(request.querystring).forEach(function (key) {
    var param = request.querystring[key];
    (param.multiValue || [param]).forEach(function (item) {
      query.push(item.value === '' ? key : key + '=' + item.value);
    });
  });

  return {
    statusCode: 301,
    statusDescription: 'Moved Permanently',
    headers: {
      location: {
        value: 'https://dfw-dragevents.com' + request.uri + (query.length ? '?' + query.join('&') : '')
      }
    }
  };
}

# Dev server: static files with caching disabled, so edits always show on refresh.
# Run: ruby server.rb [port]
require "webrick"
port = (ARGV[0] || 8080).to_i
server = WEBrick::HTTPServer.new(Port: port, DocumentRoot: __dir__, AccessLog: [])
server.mount_proc("/") do |req, res|
  WEBrick::HTTPServlet::FileHandler.new(server, __dir__).service(req, res)
  res["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
  res["Pragma"] = "no-cache"
  res["Expires"] = "0"
  res.header.delete("etag"); res.header.delete("last-modified")
end
trap("INT") { server.shutdown }
puts "Serving #{__dir__} on http://localhost:#{port} (no cache)"
server.start

let { Response } = require('./responseHandler'); 
let jwt = require("jsonwebtoken");
let users = require('../schemas/users');

module.exports = {
    Authentication: async function (req, res, next) {
        let token = req.headers.authorization ? req.headers.authorization : req.cookies.token;

        if (!token || !token.startsWith("Bearer")) {
            return Response(res, 403, false, "Yêu cầu xác thực (Không tìm thấy token)");
        }
        
        try {
            token = token.split(" ")[1];
            
            const decoded = jwt.verify(token, "NNPTUD"); 

            req.userId = decoded._id; 
            next();

        } catch (error) {
            return Response(res, 401, false, "Token không hợp lệ hoặc đã hết hạn");
        }
    },

    Authorization: function (...roleRequire) {
        return async function (req, res, next) {
            try {
                let userId = req.userId; 
                let user = await users.findById(userId).populate({
                    path: 'role',
                    select: 'name'
                });

                if (!user) {
                    return Response(res, 404, false, "Không tìm thấy người dùng");
                }

                let role = user.role.name;
                if(roleRequire.includes(role)){
                    next();
                } else {
                    Response(res, 403, false, "Bạn không đủ quyền");
                }
            } catch (error) {
                Response(res, 500, false, "Lỗi server khi phân quyền");
            }
        }
    }
}